import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format, formatDistanceToNow } from "date-fns";
import {
  Archive,
  Search,
  RotateCcw,
  Trash2,
  Users,
  Calendar,
  FileText,
  Briefcase,
  Mail,
  Handshake,
  History,
  Eye,
  XCircle,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { DebtorHistoryDialog } from "@/components/admin/DebtorHistoryDialog";
import { ResubmissionDetailsDialog } from "@/components/admin/ResubmissionDetailsDialog";
import { RejectedCaseDetailSheet } from "@/components/admin/RejectedCaseDetailSheet";

// Unified interface for all archived items
interface ArchivedItem {
  id: string;
  name: string;
  email: string;
  type: "single_lead" | "bulk_lead" | "pending_invitation" | "partner_invitation" | "partner_application" | "client" | "case" | "rejected_case" | "final_rejection";
  source_table: string;
  archived_at: string | null;
  archived_reason: string | null;
  archived_from_status: string | null;
  created_at: string;
  // Type-specific data
  case_count?: number;
  judgment_amount?: number;
  debtor_name?: string;
  debtor_ssn_last4?: string | null;
  estimated_case_count?: number;
  total_judgment_value?: string;
  // Rejected case specific
  rejection_category?: string | null;
  rejection_notes?: string | null;
  rejection_date?: string | null;
  has_pending_resubmission?: boolean;
  organization_name?: string | null;
  // Final rejection specific
  is_final_rejection?: boolean;
  final_rejection_reason?: string | null;
  final_rejection_date?: string | null;
}

export default function ArchivedClients() {
  const [allItems, setAllItems] = useState<ArchivedItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [selectedItem, setSelectedItem] = useState<ArchivedItem | null>(null);
  const [showRestoreDialog, setShowRestoreDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Debtor history dialog
  const [showDebtorHistory, setShowDebtorHistory] = useState(false);
  const [selectedDebtor, setSelectedDebtor] = useState<{ name: string; ssn?: string | null }>({ name: "" });

  // Resubmission details dialog
  const [showResubmissionDialog, setShowResubmissionDialog] = useState(false);
  const [selectedResubmissionCase, setSelectedResubmissionCase] = useState<{ id: string; caseNumber: string } | null>(null);

  // Rejected case detail sheet
  const [showRejectedSheet, setShowRejectedSheet] = useState(false);
  const [selectedRejectedCaseId, setSelectedRejectedCaseId] = useState<string | null>(null);

  useEffect(() => {
    fetchAllArchivedItems();
  }, []);

  const fetchAllArchivedItems = async () => {
    setIsLoading(true);
    try {
      const items: ArchivedItem[] = [];

      // 1. Fetch archived single leads
      const { data: leads } = await supabase
        .from("leads")
        .select("id, full_name, email, archived_at, archived_reason, archived_from_status, created_at")
        .eq("status", "archived")
        .order("archived_at", { ascending: false });

      leads?.forEach((lead) => {
        items.push({
          id: lead.id,
          name: lead.full_name,
          email: lead.email,
          type: "single_lead",
          source_table: "leads",
          archived_at: lead.archived_at,
          archived_reason: lead.archived_reason,
          archived_from_status: lead.archived_from_status,
          created_at: lead.created_at,
        });
      });

      // 2. Fetch archived bulk submissions
      const { data: bulkLeads } = await supabase
        .from("bulk_case_submissions")
        .select("id, full_name, email, archived_at, archived_reason, archived_from_status, created_at, estimated_case_count, total_judgment_value")
        .eq("status", "archived")
        .order("archived_at", { ascending: false });

      bulkLeads?.forEach((bulk) => {
        items.push({
          id: bulk.id,
          name: bulk.full_name,
          email: bulk.email,
          type: "bulk_lead",
          source_table: "bulk_case_submissions",
          archived_at: bulk.archived_at,
          archived_reason: bulk.archived_reason,
          archived_from_status: bulk.archived_from_status,
          created_at: bulk.created_at,
          estimated_case_count: bulk.estimated_case_count,
          total_judgment_value: bulk.total_judgment_value,
        });
      });

      // 3. Fetch archived pending invitations (lead_invitations)
      const { data: invitations } = await supabase
        .from("lead_invitations")
        .select("id, lead_id, archived_at, archived_reason, invited_at, leads(full_name, email)")
        .eq("status", "archived")
        .order("archived_at", { ascending: false });

      invitations?.forEach((inv: any) => {
        items.push({
          id: inv.id,
          name: inv.leads?.full_name || "Unknown",
          email: inv.leads?.email || "",
          type: "pending_invitation",
          source_table: "lead_invitations",
          archived_at: inv.archived_at,
          archived_reason: inv.archived_reason,
          archived_from_status: "pending",
          created_at: inv.invited_at,
        });
      });

      // 4. Fetch archived partner invitations
      const { data: partnerInvitations } = await supabase
        .from("partner_invitations")
        .select("id, organization_id, archived_at, archived_reason, created_at, organizations(name, contact_email)")
        .eq("status", "archived")
        .order("archived_at", { ascending: false });

      partnerInvitations?.forEach((inv: any) => {
        items.push({
          id: inv.id,
          name: inv.organizations?.name || "Unknown Partner",
          email: inv.organizations?.contact_email || "",
          type: "partner_invitation",
          source_table: "partner_invitations",
          archived_at: inv.archived_at,
          archived_reason: inv.archived_reason || "manual",
          archived_from_status: "pending",
          created_at: inv.created_at,
        });
      });

      // 5. Fetch archived partner applications
      const { data: partnerApps } = await supabase
        .from("partner_applications")
        .select("id, full_name, email, archived_at, archived_reason, archived_from_status, created_at, estimated_case_count, total_judgment_value")
        .eq("status", "archived")
        .order("archived_at", { ascending: false });

      partnerApps?.forEach((app) => {
        items.push({
          id: app.id,
          name: app.full_name,
          email: app.email,
          type: "partner_application",
          source_table: "partner_applications",
          archived_at: app.archived_at,
          archived_reason: app.archived_reason,
          archived_from_status: app.archived_from_status,
          created_at: app.created_at,
          estimated_case_count: app.estimated_case_count,
          total_judgment_value: app.total_judgment_value,
        });
      });

      // 6. Fetch archived clients (organizations)
      const { data: orgs } = await supabase
        .from("organizations")
        .select("id, name, contact_email, archived_at, archived_reason, created_at")
        .eq("account_status", "archived")
        .order("archived_at", { ascending: false });

      // Get case counts for orgs
      for (const org of orgs || []) {
        const { count } = await supabase
          .from("cases")
          .select("*", { count: "exact", head: true })
          .eq("organization_id", org.id);

        items.push({
          id: org.id,
          name: org.name,
          email: org.contact_email,
          type: "client",
          source_table: "organizations",
          archived_at: org.archived_at,
          archived_reason: org.archived_reason,
          archived_from_status: null,
          created_at: org.created_at,
          case_count: count || 0,
        });
      }

      // 7. Fetch archived cases
      const { data: cases } = await supabase
        .from("cases")
        .select(`
          id, case_number, debtor_name, debtor_ssn_last4, original_judgment_amount,
          archived_at, archived_reason, archived_from_status, created_at,
          organizations(name, contact_email)
        `)
        .eq("status", "archived")
        .order("archived_at", { ascending: false });

      cases?.forEach((c: any) => {
        items.push({
          id: c.id,
          name: c.debtor_name || c.case_number,
          email: c.organizations?.contact_email || "",
          type: "case",
          source_table: "cases",
          archived_at: c.archived_at,
          archived_reason: c.archived_reason,
          archived_from_status: c.archived_from_status,
          created_at: c.created_at,
          judgment_amount: c.original_judgment_amount,
          debtor_name: c.debtor_name,
          debtor_ssn_last4: c.debtor_ssn_last4,
        });
      });

      // 8. Fetch rejected cases (separate from archived) - exclude final rejections
      const { data: rejectedCases } = await supabase
        .from("cases")
        .select(`
          id, case_number, debtor_name, debtor_ssn_last4, original_judgment_amount,
          rejection_category, rejection_notes, rejection_date, created_at,
          is_final_rejection, final_rejection_reason, final_rejection_date,
          organizations(name, contact_email)
        `)
        .eq("status", "rejected")
        .or("is_final_rejection.is.null,is_final_rejection.eq.false")
        .order("rejection_date", { ascending: false });

      // Check for pending resubmissions
      const rejectedCaseIds = rejectedCases?.map(c => c.id) || [];
      let pendingResubmissions: Record<string, boolean> = {};
      
      if (rejectedCaseIds.length > 0) {
        // Use reviewed_at IS NULL for consistency - this is the canonical "not reviewed yet" check
        const { data: resubmissions } = await supabase
          .from("case_resubmissions")
          .select("case_id")
          .in("case_id", rejectedCaseIds)
          .is("reviewed_at", null);
        
        resubmissions?.forEach(r => {
          pendingResubmissions[r.case_id] = true;
        });
      }

      rejectedCases?.forEach((c: any) => {
        items.push({
          id: c.id,
          name: c.debtor_name || c.case_number,
          email: c.organizations?.contact_email || "",
          type: "rejected_case",
          source_table: "cases",
          archived_at: c.rejection_date,
          archived_reason: c.rejection_category || "rejected",
          archived_from_status: "pending_review",
          created_at: c.created_at,
          judgment_amount: c.original_judgment_amount,
          debtor_name: c.debtor_name,
          debtor_ssn_last4: c.debtor_ssn_last4,
          rejection_category: c.rejection_category,
          rejection_notes: c.rejection_notes,
          rejection_date: c.rejection_date,
          has_pending_resubmission: pendingResubmissions[c.id] || false,
          organization_name: c.organizations?.name,
        });
      });

      // 9. Fetch final rejections (permanent, cannot be undone)
      const { data: finalRejections } = await supabase
        .from("cases")
        .select(`
          id, case_number, debtor_name, debtor_ssn_last4, original_judgment_amount,
          rejection_category, rejection_notes, rejection_date, created_at,
          is_final_rejection, final_rejection_reason, final_rejection_date,
          organizations(name, contact_email)
        `)
        .eq("is_final_rejection", true)
        .order("final_rejection_date", { ascending: false });

      finalRejections?.forEach((c: any) => {
        items.push({
          id: c.id,
          name: c.debtor_name || c.case_number,
          email: c.organizations?.contact_email || "",
          type: "final_rejection",
          source_table: "cases",
          archived_at: c.final_rejection_date || c.rejection_date,
          archived_reason: c.final_rejection_reason || c.rejection_category || "final_rejection",
          archived_from_status: "rejected",
          created_at: c.created_at,
          judgment_amount: c.original_judgment_amount,
          debtor_name: c.debtor_name,
          debtor_ssn_last4: c.debtor_ssn_last4,
          rejection_category: c.rejection_category,
          rejection_notes: c.rejection_notes,
          rejection_date: c.rejection_date,
          has_pending_resubmission: false,
          organization_name: c.organizations?.name,
          is_final_rejection: true,
          final_rejection_reason: c.final_rejection_reason,
          final_rejection_date: c.final_rejection_date,
        });
      });

      // Sort by archived_at date
      items.sort((a, b) => {
        const dateA = a.archived_at ? new Date(a.archived_at).getTime() : 0;
        const dateB = b.archived_at ? new Date(b.archived_at).getTime() : 0;
        return dateB - dateA;
      });

      setAllItems(items);
    } catch (error) {
      console.error("Error fetching archived items:", error);
      toast.error("Failed to load archived items");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRestore = async () => {
    if (!selectedItem) return;
    setIsProcessing(true);

    try {
      const originalStatus = selectedItem.archived_from_status || getDefaultStatus(selectedItem.type);

      switch (selectedItem.source_table) {
        case "leads":
          await supabase
            .from("leads")
            .update({ 
              status: originalStatus, 
              archived_at: null, 
              archived_reason: null,
              archived_from_status: null 
            })
            .eq("id", selectedItem.id);
          break;

        case "bulk_case_submissions":
          await supabase
            .from("bulk_case_submissions")
            .update({ 
              status: originalStatus, 
              archived_at: null, 
              archived_reason: null,
              archived_from_status: null 
            })
            .eq("id", selectedItem.id);
          break;

        case "lead_invitations":
          await supabase
            .from("lead_invitations")
            .update({ 
              status: "pending", 
              archived_at: null, 
              archived_reason: null 
            })
            .eq("id", selectedItem.id);
          break;

        case "partner_invitations":
          await supabase
            .from("partner_invitations")
            .update({ 
              status: "pending", 
              archived_at: null, 
              archived_reason: null 
            })
            .eq("id", selectedItem.id);
          break;

        case "partner_applications":
          await supabase
            .from("partner_applications")
            .update({ 
              status: originalStatus, 
              archived_at: null, 
              archived_reason: null,
              archived_from_status: null 
            })
            .eq("id", selectedItem.id);
          break;

        case "organizations":
          const previousStatus = (selectedItem.case_count || 0) > 0 ? "pending_submission" : "new_signup";
          await supabase
            .from("organizations")
            .update({
              account_status: previousStatus,
              archived_at: null,
              archived_reason: null,
              archived_by: null,
            })
            .eq("id", selectedItem.id);
          break;

        case "cases":
          await supabase
            .from("cases")
            .update({
              status: originalStatus as any,
              archived_at: null,
              archived_reason: null,
              archived_from_status: null,
              archived_by: null,
            })
            .eq("id", selectedItem.id);
          break;

        // Handle rejected cases - restore to pending_review
        case "cases_rejected":
          await supabase
            .from("cases")
            .update({
              status: "pending_review" as any,
              rejection_category: null,
              rejection_notes: null,
              rejection_date: null,
              rejected_by: null,
            })
            .eq("id", selectedItem.id);
          break;
      }

      toast.success(`${selectedItem.name} has been restored`);
      setShowRestoreDialog(false);
      setSelectedItem(null);
      fetchAllArchivedItems();
    } catch (error: any) {
      console.error("Error restoring item:", error);
      toast.error(`Failed to restore: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const getDefaultStatus = (type: ArchivedItem["type"]) => {
    switch (type) {
      case "single_lead":
      case "bulk_lead":
      case "partner_application":
        return "new";
      case "pending_invitation":
      case "partner_invitation":
        return "pending";
      case "client":
        return "active";
      case "case":
        return "active";
      case "rejected_case":
        return "pending_review";
      default:
        return "new";
    }
  };

  // Handle archiving rejected cases
  const handleArchiveRejected = async (item: ArchivedItem) => {
    setIsProcessing(true);
    try {
      await supabase
        .from("cases")
        .update({
          status: "archived" as any,
          archived_at: new Date().toISOString(),
          archived_reason: "rejected",
          archived_from_status: "rejected",
        })
        .eq("id", item.id);
      
      toast.success(`${item.name} has been moved to archive`);
      fetchAllArchivedItems();
    } catch (error: any) {
      console.error("Error archiving rejected case:", error);
      toast.error(`Failed to archive: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle restoring rejected case to review - preserves rejection history
  const handleRestoreRejectedToReview = async (item: ArchivedItem) => {
    setIsProcessing(true);
    try {
      // Preserve rejection history before clearing
      await supabase
        .from("cases")
        .update({
          status: "pending_review" as any,
          // Store previous rejection info for staff reference
          was_previously_rejected: true,
          previous_rejection_category: item.rejection_category,
          previous_rejection_notes: item.rejection_notes,
          previous_rejection_date: item.rejection_date,
          // Clear current rejection fields
          rejection_category: null,
          rejection_notes: null,
          rejection_date: null,
          rejected_by: null,
        })
        .eq("id", item.id);

      // Mark the resubmission as approved if there is one
      if (item.has_pending_resubmission) {
        const { data: { user } } = await supabase.auth.getUser();
        await supabase
          .from("case_resubmissions")
          .update({
            review_outcome: "approved",
            reviewed_at: new Date().toISOString(),
            reviewed_by: user?.id,
          })
          .eq("case_id", item.id)
          .is("reviewed_at", null);
      }
      
      toast.success(`${item.name} has been restored to review queue`);
      fetchAllArchivedItems();
    } catch (error: any) {
      console.error("Error restoring rejected case:", error);
      toast.error(`Failed to restore: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedItem) return;

    // Only allow deletion of clients without cases
    if (selectedItem.type === "client" && (selectedItem.case_count || 0) > 0) {
      toast.error("Cannot delete client with existing cases");
      setShowDeleteDialog(false);
      return;
    }

    setIsProcessing(true);

    try {
      await supabase.from(selectedItem.source_table as any).delete().eq("id", selectedItem.id);
      toast.success(`${selectedItem.name} has been permanently deleted`);
      setShowDeleteDialog(false);
      setSelectedItem(null);
      fetchAllArchivedItems();
    } catch (error: any) {
      console.error("Error deleting item:", error);
      toast.error(`Failed to delete: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const getTypeBadge = (type: ArchivedItem["type"]) => {
    switch (type) {
      case "single_lead":
        return <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20">Single Lead</Badge>;
      case "bulk_lead":
        return <Badge className="bg-purple-500/10 text-purple-600 border-purple-500/20">Bulk Lead</Badge>;
      case "pending_invitation":
        return <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20">Lead Invite</Badge>;
      case "partner_invitation":
        return <Badge className="bg-pink-500/10 text-pink-600 border-pink-500/20">Partner Invite</Badge>;
      case "partner_application":
        return <Badge className="bg-orange-500/10 text-orange-600 border-orange-500/20">Partner App</Badge>;
      case "client":
        return <Badge className="bg-green-500/10 text-green-600 border-green-500/20">Client</Badge>;
      case "case":
        return <Badge className="bg-slate-500/10 text-slate-600 border-slate-500/20">Case</Badge>;
      case "rejected_case":
        return <Badge className="bg-red-500/10 text-red-600 border-red-500/20">Rejected</Badge>;
    }
  };

  const getRejectionCategoryBadge = (category: string | null | undefined) => {
    switch (category) {
      case "insufficient_info":
        return <Badge variant="outline" className="border-amber-500 text-amber-600">Insufficient Info</Badge>;
      case "out_of_jurisdiction":
        return <Badge variant="outline" className="border-blue-500 text-blue-600">Out of Jurisdiction</Badge>;
      case "low_value":
        return <Badge variant="outline" className="border-slate-500 text-slate-600">Low Value</Badge>;
      case "debtor_deceased":
        return <Badge variant="outline" className="border-purple-500 text-purple-600">Debtor Deceased</Badge>;
      case "bankruptcy":
        return <Badge variant="outline" className="border-red-500 text-red-600">Bankruptcy</Badge>;
      case "statute_limitations":
        return <Badge variant="outline" className="border-orange-500 text-orange-600">Statute Expired</Badge>;
      case "unenforceable":
        return <Badge variant="outline" className="border-pink-500 text-pink-600">Unenforceable</Badge>;
      case "duplicate":
        return <Badge variant="outline" className="border-cyan-500 text-cyan-600">Duplicate</Badge>;
      default:
        return <Badge variant="outline">{category || "Rejected"}</Badge>;
    }
  };

  const getReasonBadge = (reason: string | null) => {
    switch (reason) {
      case "no_submission":
        return <Badge variant="outline">No Submissions</Badge>;
      case "incomplete_onboarding":
        return <Badge variant="outline" className="border-amber-500 text-amber-600">Incomplete</Badge>;
      case "client_withdrew":
        return <Badge variant="outline" className="border-red-500 text-red-600">Withdrew</Badge>;
      case "manual":
        return <Badge variant="outline">Manual</Badge>;
      case "completed":
        return <Badge variant="outline" className="border-green-500 text-green-600">Completed</Badge>;
      case "stalled":
        return <Badge variant="outline" className="border-amber-500 text-amber-600">Stalled</Badge>;
      default:
        return <Badge variant="outline">{reason || "Unknown"}</Badge>;
    }
  };

  // Filter items by tab and search
  const filteredItems = allItems.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.organization_name?.toLowerCase().includes(searchTerm.toLowerCase()) || false);

    if (activeTab === "all") return matchesSearch && item.type !== "rejected_case";
    if (activeTab === "leads") return matchesSearch && item.type === "single_lead";
    if (activeTab === "bulk") return matchesSearch && item.type === "bulk_lead";
    if (activeTab === "invitations") return matchesSearch && (item.type === "pending_invitation" || item.type === "partner_invitation");
    if (activeTab === "partners") return matchesSearch && item.type === "partner_application";
    if (activeTab === "clients") return matchesSearch && item.type === "client";
    if (activeTab === "cases") return matchesSearch && item.type === "case";
    if (activeTab === "rejected") return matchesSearch && item.type === "rejected_case";
    if (activeTab === "final") return matchesSearch && item.type === "final_rejection";
    return matchesSearch;
  });

  // Count by type
  const rejectedItems = allItems.filter((i) => i.type === "rejected_case");
  const finalRejectionItems = allItems.filter((i) => i.type === "final_rejection");
  const pendingReReviewCount = rejectedItems.filter((i) => i.has_pending_resubmission).length;
  
  const counts = {
    all: allItems.filter((i) => i.type !== "rejected_case" && i.type !== "final_rejection").length,
    leads: allItems.filter((i) => i.type === "single_lead").length,
    bulk: allItems.filter((i) => i.type === "bulk_lead").length,
    invitations: allItems.filter((i) => i.type === "pending_invitation" || i.type === "partner_invitation").length,
    partners: allItems.filter((i) => i.type === "partner_application").length,
    clients: allItems.filter((i) => i.type === "client").length,
    cases: allItems.filter((i) => i.type === "case").length,
    rejected: rejectedItems.length,
    pendingReReview: pendingReReviewCount,
    final: finalRejectionItems.length,
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Archive Center</h1>
            <p className="text-muted-foreground">
              Archived items from all stages of intake, onboarding, and cases
            </p>
          </div>
          <Badge variant="outline" className="gap-1 w-fit">
            <Archive className="h-3 w-3" />
            {allItems.length} total archived
          </Badge>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 grid-cols-2 md:grid-cols-4 lg:grid-cols-8">
          <Card className="cursor-pointer hover:border-primary/50" onClick={() => setActiveTab("all")}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium">Total</CardTitle>
              <Archive className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{counts.all}</div>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:border-primary/50" onClick={() => setActiveTab("leads")}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium">Leads</CardTitle>
              <Users className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{counts.leads}</div>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:border-primary/50" onClick={() => setActiveTab("bulk")}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium">Bulk</CardTitle>
              <FileText className="h-4 w-4 text-purple-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{counts.bulk}</div>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:border-primary/50" onClick={() => setActiveTab("invitations")}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium">Invites</CardTitle>
              <Mail className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{counts.invitations}</div>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:border-primary/50" onClick={() => setActiveTab("partners")}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium">Partners</CardTitle>
              <Handshake className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{counts.partners}</div>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:border-primary/50" onClick={() => setActiveTab("clients")}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium">Clients</CardTitle>
              <Briefcase className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{counts.clients}</div>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:border-primary/50" onClick={() => setActiveTab("cases")}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium">Cases</CardTitle>
              <FileText className="h-4 w-4 text-slate-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{counts.cases}</div>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:border-primary/50 border-red-500/30" onClick={() => setActiveTab("rejected")}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium">Rejected</CardTitle>
              <XCircle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{counts.rejected}</div>
              {counts.pendingReReview > 0 && (
                <div className="text-xs text-amber-600 flex items-center gap-1 mt-1">
                  <AlertCircle className="h-3 w-3" />
                  {counts.pendingReReview} pending re-review
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Main Content with Tabs */}
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full md:w-auto">
                <TabsList>
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="leads">Leads</TabsTrigger>
                  <TabsTrigger value="bulk">Bulk</TabsTrigger>
                  <TabsTrigger value="invitations">Invites</TabsTrigger>
                  <TabsTrigger value="partners">Partners</TabsTrigger>
                  <TabsTrigger value="clients">Clients</TabsTrigger>
                  <TabsTrigger value="cases">Cases</TabsTrigger>
                  <TabsTrigger value="rejected" className="text-red-600 data-[state=active]:text-red-600">
                    Rejected
                    {counts.pendingReReview > 0 && (
                      <Badge className="ml-1 bg-amber-500 text-white text-xs px-1.5 py-0">
                        {counts.pendingReReview}
                      </Badge>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="final" className="text-gray-600 data-[state=active]:text-gray-800">
                    Final ({counts.final})
                  </TabsTrigger>
                </TabsList>
              </Tabs>
              <div className="relative w-full md:w-64">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search archived..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Archive className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No archived items</p>
                <p className="text-sm">Archived items will appear here</p>
              </div>
            ) : activeTab === "rejected" ? (
                // Special table layout for rejected cases
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Debtor / Case</TableHead>
                      <TableHead>Client</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Rejection Reason</TableHead>
                      <TableHead>Rejected</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredItems.map((item) => (
                      <TableRow key={`${item.source_table}-${item.id}`} className={item.has_pending_resubmission ? "bg-amber-50/50 dark:bg-amber-950/20" : ""}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{item.name}</div>
                            {item.debtor_ssn_last4 && (
                              <div className="text-xs text-muted-foreground">
                                SSN: ***-**-{item.debtor_ssn_last4}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">{item.organization_name || "—"}</div>
                          <div className="text-xs text-muted-foreground">{item.email}</div>
                        </TableCell>
                        <TableCell>
                          {item.judgment_amount ? (
                            <span className="font-medium">${item.judgment_amount.toLocaleString()}</span>
                          ) : "—"}
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            {getRejectionCategoryBadge(item.rejection_category)}
                            {item.rejection_notes && (
                              <div className="text-xs text-muted-foreground max-w-[200px] truncate" title={item.rejection_notes}>
                                {item.rejection_notes}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            {item.rejection_date
                              ? formatDistanceToNow(new Date(item.rejection_date), { addSuffix: true })
                              : "Unknown"}
                          </div>
                        </TableCell>
                        <TableCell>
                          {item.has_pending_resubmission ? (
                            <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20 flex items-center gap-1 w-fit">
                              <RefreshCw className="h-3 w-3" />
                              Pending Re-Review
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-muted-foreground">
                              Rejected
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {/* View Full Details button */}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedRejectedCaseId(item.id);
                                setShowRejectedSheet(true);
                              }}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View Details
                            </Button>
                            {/* Quick actions */}
                            {item.has_pending_resubmission ? (
                              <Button
                                variant="default"
                                size="sm"
                                className="bg-amber-500 hover:bg-amber-600"
                                onClick={() => handleRestoreRejectedToReview(item)}
                                disabled={isProcessing}
                              >
                                <RotateCcw className="h-4 w-4 mr-1" />
                                Approve
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-muted-foreground"
                                onClick={() => handleArchiveRejected(item)}
                                disabled={isProcessing}
                                title="Move to archive"
                              >
                                <Archive className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                // Standard table layout for other tabs
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Was At Stage</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Archived</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredItems.map((item) => (
                      <TableRow key={`${item.source_table}-${item.id}`}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{item.name}</div>
                            <div className="text-sm text-muted-foreground">{item.email}</div>
                            {item.type === "case" && item.judgment_amount && (
                              <div className="text-xs text-muted-foreground">
                                ${item.judgment_amount.toLocaleString()}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>{getTypeBadge(item.type)}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="capitalize">
                            {item.archived_from_status || "—"}
                          </Badge>
                        </TableCell>
                        <TableCell>{getReasonBadge(item.archived_reason)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            {item.archived_at
                              ? formatDistanceToNow(new Date(item.archived_at), { addSuffix: true })
                              : "Unknown"}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {/* Debtor History button for cases */}
                            {item.type === "case" && item.debtor_name && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedDebtor({
                                    name: item.debtor_name!,
                                    ssn: item.debtor_ssn_last4,
                                  });
                                  setShowDebtorHistory(true);
                                }}
                              >
                                <History className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedItem(item);
                                setShowRestoreDialog(true);
                              }}
                            >
                              <RotateCcw className="h-4 w-4 mr-1" />
                              Restore
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive"
                              onClick={() => {
                                setSelectedItem(item);
                                setShowDeleteDialog(true);
                              }}
                              disabled={item.type === "client" && (item.case_count || 0) > 0}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
          </CardContent>
        </Card>

        {/* Restore Dialog */}
        <Dialog open={showRestoreDialog} onOpenChange={setShowRestoreDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Restore {selectedItem?.type === "case" ? "Case" : "Item"}</DialogTitle>
              <DialogDescription>
                This will restore <strong>{selectedItem?.name}</strong> to its previous stage
                {selectedItem?.archived_from_status && (
                  <span> ({selectedItem.archived_from_status})</span>
                )}
                .
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <p className="text-sm text-muted-foreground">
                {selectedItem?.type === "client"
                  ? "The client will be moved back to the appropriate queue and can resume operations."
                  : selectedItem?.type === "case"
                  ? "The case will be restored to its previous status and all historical data will be accessible."
                  : "The item will be restored to its previous status in the intake pipeline."}
              </p>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowRestoreDialog(false)}
                disabled={isProcessing}
              >
                Cancel
              </Button>
              <Button onClick={handleRestore} disabled={isProcessing}>
                {isProcessing ? "Restoring..." : "Restore"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation */}
        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Permanently Delete?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete{" "}
                <strong>{selectedItem?.name}</strong> and all associated data.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isProcessing}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                disabled={isProcessing}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {isProcessing ? "Deleting..." : "Delete Permanently"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Debtor History Dialog */}
        <DebtorHistoryDialog
          open={showDebtorHistory}
          onOpenChange={setShowDebtorHistory}
          debtorName={selectedDebtor.name}
          ssnLast4={selectedDebtor.ssn}
        />

        {/* Resubmission Details Dialog */}
        {selectedResubmissionCase && (
          <ResubmissionDetailsDialog
            open={showResubmissionDialog}
            onOpenChange={setShowResubmissionDialog}
            caseId={selectedResubmissionCase.id}
            caseNumber={selectedResubmissionCase.caseNumber}
            onApprove={() => {
              const item = allItems.find(i => i.id === selectedResubmissionCase.id);
              if (item) handleRestoreRejectedToReview(item);
              setShowResubmissionDialog(false);
            }}
          />
        )}

        {/* Rejected Case Detail Sheet */}
        <RejectedCaseDetailSheet
          open={showRejectedSheet}
          onOpenChange={setShowRejectedSheet}
          caseId={selectedRejectedCaseId}
          onApprove={fetchAllArchivedItems}
          onArchive={fetchAllArchivedItems}
          onFinalReject={fetchAllArchivedItems}
        />
      </div>
    </DashboardLayout>
  );
}
