import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { differenceInDays, format } from "date-fns";
import {
  Building2,
  Mail,
  Phone,
  Calendar,
  FileText,
  Eye,
  CheckCircle,
  AlertTriangle,
  Send,
  Archive,
  Clock,
  MapPin,
  Link2,
  Users,
  Globe,
  ChevronDown,
  ChevronRight,
  XCircle,
  Loader2,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { SendClientReminderDialog } from "./SendClientReminderDialog";
import { ArchiveClientDialog } from "@/components/dialogs/ArchiveClientDialog";

interface ClientCase {
  id: string;
  case_number: string;
  debtor_name: string;
  original_judgment_amount: number;
  judgment_date: string;
  judgment_state: string;
  status: string;
  submitted_at: string;
  score?: number;
}

interface OrganizationDetails {
  id: string;
  name: string;
  contact_email: string;
  contact_phone: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  industry_type: string | null;
  created_at: string;
  account_status: string;
  source_type: string;
}

interface ClientProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organizationId: string;
  onDataChange?: () => void;
}

export function ClientProfileDialog({
  open,
  onOpenChange,
  organizationId,
  onDataChange,
}: ClientProfileDialogProps) {
  const navigate = useNavigate();
  const [organization, setOrganization] = useState<OrganizationDetails | null>(null);
  const [cases, setCases] = useState<ClientCase[]>([]);
  const [selectedCaseIds, setSelectedCaseIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [showReminderDialog, setShowReminderDialog] = useState(false);
  const [showArchiveDialog, setShowArchiveDialog] = useState(false);
  
  // Approval dialog state
  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const [assignmentType, setAssignmentType] = useState<"contingency" | "outright">("contingency");
  const [purchaseAmount, setPurchaseAmount] = useState("");
  const [isDeceasedCreditor, setIsDeceasedCreditor] = useState(false);
  const [approvalNotes, setApprovalNotes] = useState("");
  const [isApproving, setIsApproving] = useState(false);
  
  // Collapsible sections state
  const [pendingOpen, setPendingOpen] = useState(true);
  const [otherOpen, setOtherOpen] = useState(true);

  useEffect(() => {
    if (open && organizationId) {
      fetchData();
      // Reset selection when dialog opens
      setSelectedCaseIds([]);
    }
  }, [open, organizationId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: orgData, error: orgError } = await supabase
        .from("organizations")
        .select("*")
        .eq("id", organizationId)
        .single();

      if (orgError) throw orgError;
      setOrganization(orgData);

      const { data: casesData, error: casesError } = await supabase
        .from("cases")
        .select("*")
        .eq("organization_id", organizationId)
        .order("submitted_at", { ascending: false });

      if (casesError) throw casesError;

      const casesWithScores = (casesData || []).map((c) => ({
        ...c,
        score: calculateScore(c),
      }));

      setCases(casesWithScores);
    } catch (error) {
      console.error("Error fetching client data:", error);
      toast.error("Failed to load client data");
    } finally {
      setLoading(false);
    }
  };

  const calculateScore = (caseItem: any): number => {
    let score = 0;
    
    // CORE JUDGMENT INFO (max 30)
    if (caseItem.judgment_state && ['MI','IL','IN','MN','WI'].includes(caseItem.judgment_state)) score += 5;
    if (caseItem.judgment_county) score += 5;
    if (caseItem.court_case_number) score += 5;
    if (caseItem.court_name) score += 5;
    if (caseItem.judgment_date) score += 5;
    if (caseItem.original_judgment_amount && caseItem.original_judgment_amount >= 1000) score += 5;
    
    // DEBTOR IDENTITY (max 25)
    if (caseItem.debtor_name || (caseItem.debtor_first_name && caseItem.debtor_last_name)) score += 5;
    if (caseItem.debtor_address_line1) score += 5;
    if (caseItem.debtor_phone) score += 3;
    if (caseItem.debtor_email) score += 3;
    if (caseItem.debtor_dob) score += 3;
    if (caseItem.debtor_county) score += 3;
    
    // ENFORCEMENT DATA (max 25)
    if (caseItem.employer_name) score += 8;
    if (caseItem.employer_address) score += 4;
    if (caseItem.known_bank_name) score += 8;
    if (caseItem.vehicle_description) score += 5;
    
    // SCREENING (max 20)
    score += 10;
    if (caseItem.has_bankruptcy_filing === true) score -= 15;
    if (caseItem.is_military_service_member === true) score -= 10;
    if (caseItem.judgment_date) {
      const yearsOld = (Date.now() - new Date(caseItem.judgment_date).getTime()) / (1000*60*60*24*365);
      if (yearsOld <= 2) score += 10;
      else if (yearsOld <= 5) score += 5;
    }

    return Math.max(0, Math.min(100, Math.round(score)));
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { variant: string; label: string }> = {
      pending_review: { variant: "bg-amber-500/10 text-amber-500", label: "Pending Review" },
      contract_pending: { variant: "bg-blue-500/10 text-blue-500", label: "Contract Pending" },
      contract_signed: { variant: "bg-purple-500/10 text-purple-500", label: "Contract Signed" },
      active: { variant: "bg-green-500/10 text-green-500", label: "Active" },
      archived: { variant: "bg-gray-500/10 text-gray-500", label: "Archived" },
      withdrawn: { variant: "bg-red-500/10 text-red-500", label: "Withdrawn" },
      rejected: { variant: "bg-red-600/10 text-red-600", label: "Rejected" },
      dormant: { variant: "bg-orange-500/10 text-orange-500", label: "Dormant" },
      settled: { variant: "bg-emerald-500/10 text-emerald-500", label: "Settled" },
      closed: { variant: "bg-slate-500/10 text-slate-500", label: "Closed" },
    };

    const config = statusConfig[status] || { variant: "bg-muted text-muted-foreground", label: status };
    return <Badge className={config.variant}>{config.label}</Badge>;
  };

  const getAccountStatusBadge = (status: string) => {
    switch (status) {
      case "new_signup":
        return <Badge className="bg-blue-500/10 text-blue-500">New Signup</Badge>;
      case "pending_submission":
        return <Badge className="bg-amber-500/10 text-amber-500">Awaiting Cases</Badge>;
      case "onboarding":
        return <Badge className="bg-purple-500/10 text-purple-500">Onboarding</Badge>;
      case "active":
        return <Badge className="bg-green-500/10 text-green-500">Active</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getSourceTypeBadge = (sourceType: string) => {
    switch (sourceType) {
      case "lead_conversion":
        return (
          <div className="flex items-center gap-1.5">
            <Link2 className="h-3.5 w-3.5 text-blue-500" />
            <span className="text-sm">From Lead</span>
          </div>
        );
      case "partner_referral":
        return (
          <div className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-purple-500" />
            <span className="text-sm">Referral</span>
          </div>
        );
      case "direct_signup":
      default:
        return (
          <div className="flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5 text-green-500" />
            <span className="text-sm">Direct Signup</span>
          </div>
        );
    }
  };

  const getScoreBadge = (score: number) => {
    if (score >= 40) return <Badge className="bg-green-500/10 text-green-500">{score}</Badge>;
    if (score >= 25) return <Badge className="bg-amber-500/10 text-amber-500">{score}</Badge>;
    return <Badge variant="outline">{score}</Badge>;
  };

  const toggleCaseSelection = (caseId: string) => {
    setSelectedCaseIds((prev) =>
      prev.includes(caseId) ? prev.filter((id) => id !== caseId) : [...prev, caseId]
    );
  };

  const toggleSelectAll = () => {
    const pendingCases = cases.filter((c) => c.status === "pending_review");
    if (selectedCaseIds.length === pendingCases.length) {
      setSelectedCaseIds([]);
    } else {
      setSelectedCaseIds(pendingCases.map((c) => c.id));
    }
  };

  const handleBatchApprove = async () => {
    if (selectedCaseIds.length === 0) return;
    
    setIsApproving(true);
    try {
      // Update cases to contract_pending status
      const { error: updateError } = await supabase
        .from("cases")
        .update({
          status: "contract_pending",
          assignment_type: assignmentType,
          purchase_amount: assignmentType === "outright" ? parseFloat(purchaseAmount) || null : null,
          is_deceased_creditor: isDeceasedCreditor,
          notes: approvalNotes || null,
          approved_at: new Date().toISOString(),
        })
        .in("id", selectedCaseIds);

      if (updateError) throw updateError;

      // Update organization status to onboarding (move them downstream)
      if (organization) {
        const { error: orgError } = await supabase
          .from("organizations")
          .update({
            account_status: "onboarding",
            last_activity_at: new Date().toISOString(),
          })
          .eq("id", organization.id);

        if (orgError) {
          console.error("Error updating organization status:", orgError);
        }
      }

      // Generate contracts for each case
      for (const caseId of selectedCaseIds) {
        try {
          await supabase.functions.invoke("generate-assignment-contract", {
            body: { caseId },
          });
          await supabase.functions.invoke("generate-acknowledgment-contract", {
            body: { caseId },
          });
        } catch (contractError) {
          console.error("Contract generation error for case:", caseId, contractError);
        }
      }

      toast.success(`Successfully approved ${selectedCaseIds.length} case(s)`);
      
      // Reset form
      setSelectedCaseIds([]);
      setAssignmentType("contingency");
      setPurchaseAmount("");
      setIsDeceasedCreditor(false);
      setApprovalNotes("");
      setShowApprovalDialog(false);
      
      // Refresh data and close dialog (org will now be in onboarding)
      await fetchData();
      onDataChange?.();
      onOpenChange(false);
    } catch (error) {
      console.error("Error approving cases:", error);
      toast.error("Failed to approve cases");
    } finally {
      setIsApproving(false);
    }
  };

  const pendingCases = cases.filter((c) => c.status === "pending_review");
  const otherCases = cases.filter((c) => c.status !== "pending_review");
  const daysSinceSignup = organization
    ? differenceInDays(new Date(), new Date(organization.created_at))
    : 0;
  const isStale = daysSinceSignup >= 7 && cases.length === 0;

  const handleArchiveSuccess = () => {
    onDataChange?.();
    onOpenChange(false);
  };

  if (!open) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
          <DialogHeader className="flex-shrink-0">
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Client Profile & Submissions
            </DialogTitle>
          </DialogHeader>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
          ) : organization ? (
            <>
              {/* Scrollable content area */}
              <div className="flex-1 min-h-0 overflow-y-auto -mx-6 px-6">
                <div className="space-y-6 py-4">
                  {/* Client Information Header */}
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <h2 className="text-xl font-semibold">{organization.name}</h2>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-4 w-4" />
                      <span>{organization.contact_email}</span>
                    </div>
                    {organization.contact_phone && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Phone className="h-4 w-4" />
                        <span>{organization.contact_phone}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    {getAccountStatusBadge(organization.account_status)}
                    {isStale && (
                      <Badge variant="outline" className="text-amber-600 border-amber-500">
                        <AlertTriangle className="h-3 w-3 mr-1" />
                        {daysSinceSignup}d since signup
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Quick Info Cards - Now with Source Type */}
                <div className="grid grid-cols-5 gap-3">
                  <Card className="p-3">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Signed Up</p>
                        <p className="text-sm font-medium">
                          {format(new Date(organization.created_at), "MMM d, yyyy")}
                        </p>
                      </div>
                    </div>
                  </Card>
                  <Card className="p-3">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Total Cases</p>
                        <p className="text-sm font-medium">{cases.length}</p>
                      </div>
                    </div>
                  </Card>
                  <Card className="p-3">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-amber-500" />
                      <div>
                        <p className="text-xs text-muted-foreground">Pending</p>
                        <p className="text-sm font-medium">{pendingCases.length}</p>
                      </div>
                    </div>
                  </Card>
                  <Card className="p-3">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Source</p>
                      {getSourceTypeBadge(organization.source_type)}
                    </div>
                  </Card>
                  <Card className="p-3">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Age</p>
                        <p className="text-sm font-medium">{daysSinceSignup}d</p>
                      </div>
                    </div>
                  </Card>
                </div>

                {/* Address if available */}
                {organization.address_line1 && (
                  <div className="flex items-start gap-2 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4 mt-0.5" />
                    <div>
                      {organization.address_line1}
                      {organization.address_line2 && `, ${organization.address_line2}`}
                      {organization.city && `, ${organization.city}`}
                      {organization.state && `, ${organization.state}`}
                      {organization.zip_code && ` ${organization.zip_code}`}
                    </div>
                  </div>
                )}

                <Separator />

                {/* Cases Section - Grouped by Status */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Submitted Cases
                  </h3>

                  {cases.length === 0 ? (
                    <Card className="border-dashed">
                      <CardContent className="flex flex-col items-center justify-center py-8 text-center">
                        <FileText className="h-12 w-12 text-muted-foreground/50 mb-4" />
                        <p className="text-muted-foreground">No cases submitted yet</p>
                        <p className="text-sm text-muted-foreground">
                          Send a reminder to encourage case submission
                        </p>
                      </CardContent>
                    </Card>
                  ) : (
                    <>
                      {/* Pending Review Section */}
                      {pendingCases.length > 0 && (
                        <Collapsible open={pendingOpen} onOpenChange={setPendingOpen}>
                          <CollapsibleTrigger asChild>
                            <Button variant="ghost" className="w-full justify-between p-3 h-auto bg-amber-500/5 hover:bg-amber-500/10">
                              <div className="flex items-center gap-2">
                                {pendingOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                <Clock className="h-4 w-4 text-amber-500" />
                                <span className="font-medium">Pending Review</span>
                                <Badge className="bg-amber-500/10 text-amber-500">{pendingCases.length}</Badge>
                              </div>
                              {selectedCaseIds.length > 0 && (
                                <Badge className="bg-primary/10 text-primary">
                                  {selectedCaseIds.length} selected
                                </Badge>
                              )}
                            </Button>
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead className="w-8">
                                    <Checkbox
                                      checked={selectedCaseIds.length === pendingCases.length && pendingCases.length > 0}
                                      onCheckedChange={toggleSelectAll}
                                    />
                                  </TableHead>
                                  <TableHead>Case</TableHead>
                                  <TableHead>Debtor</TableHead>
                                  <TableHead>Amount</TableHead>
                                  <TableHead>State</TableHead>
                                  <TableHead>Score</TableHead>
                                  <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {pendingCases.map((caseItem) => (
                                  <TableRow key={caseItem.id}>
                                    <TableCell>
                                      <Checkbox
                                        checked={selectedCaseIds.includes(caseItem.id)}
                                        onCheckedChange={() => toggleCaseSelection(caseItem.id)}
                                      />
                                    </TableCell>
                                    <TableCell className="font-medium">{caseItem.case_number}</TableCell>
                                    <TableCell>{caseItem.debtor_name}</TableCell>
                                    <TableCell>
                                      ${caseItem.original_judgment_amount.toLocaleString()}
                                    </TableCell>
                                    <TableCell>{caseItem.judgment_state}</TableCell>
                                    <TableCell>{getScoreBadge(caseItem.score || 0)}</TableCell>
                                    <TableCell className="text-right">
                                      <Button variant="ghost" size="sm" asChild>
                                        <Link 
                                          to={`/admin/intake/${organization.id}/case/${caseItem.id}`}
                                          state={{ 
                                            source: "new-clients", 
                                            organizationId: organization.id,
                                            organizationName: organization.name 
                                          }}
                                          onClick={() => onOpenChange(false)}
                                        >
                                          <Eye className="h-4 w-4" />
                                        </Link>
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </CollapsibleContent>
                        </Collapsible>
                      )}

                      {/* Other Cases Section */}
                      {otherCases.length > 0 && (
                        <Collapsible open={otherOpen} onOpenChange={setOtherOpen}>
                          <CollapsibleTrigger asChild>
                            <Button variant="ghost" className="w-full justify-between p-3 h-auto bg-muted/50 hover:bg-muted">
                              <div className="flex items-center gap-2">
                                {otherOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                <FileText className="h-4 w-4" />
                                <span className="font-medium">Other Cases</span>
                                <Badge variant="outline">{otherCases.length}</Badge>
                              </div>
                            </Button>
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Case</TableHead>
                                  <TableHead>Debtor</TableHead>
                                  <TableHead>Amount</TableHead>
                                  <TableHead>State</TableHead>
                                  <TableHead>Status</TableHead>
                                  <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {otherCases.map((caseItem) => (
                                  <TableRow key={caseItem.id}>
                                    <TableCell className="font-medium">{caseItem.case_number}</TableCell>
                                    <TableCell>{caseItem.debtor_name}</TableCell>
                                    <TableCell>
                                      ${caseItem.original_judgment_amount.toLocaleString()}
                                    </TableCell>
                                    <TableCell>{caseItem.judgment_state}</TableCell>
                                    <TableCell>{getStatusBadge(caseItem.status)}</TableCell>
                                    <TableCell className="text-right">
                                      <Button variant="ghost" size="sm" asChild>
                                        <Link 
                                          to={`/admin/cases/${caseItem.id}`}
                                          state={{ 
                                            source: "new-clients", 
                                            organizationId: organization.id,
                                            organizationName: organization.name 
                                          }}
                                          onClick={() => onOpenChange(false)}
                                        >
                                          <Eye className="h-4 w-4" />
                                        </Link>
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </CollapsibleContent>
                        </Collapsible>
                      )}
                    </>
                  )}
                </div>

                </div>
              </div>

              {/* Fixed footer with action buttons */}
              <div className="flex-shrink-0 border-t pt-4 -mx-6 px-6 bg-background">
                <div className="flex items-center justify-between">
                  <Button
                    variant="outline"
                    onClick={() => setShowArchiveDialog(true)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Archive className="h-4 w-4 mr-2" />
                    Archive Client
                  </Button>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      onClick={() => setShowReminderDialog(true)}
                    >
                      <Send className="h-4 w-4 mr-2" />
                      Send Reminder
                    </Button>
                    {selectedCaseIds.length > 0 && (
                      <Button onClick={() => setShowApprovalDialog(true)}>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Approve {selectedCaseIds.length} Case{selectedCaseIds.length > 1 ? "s" : ""}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              Organization not found
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Inline Approval Dialog */}
      <AlertDialog open={showApprovalDialog} onOpenChange={setShowApprovalDialog}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              Approve {selectedCaseIds.length} Case{selectedCaseIds.length > 1 ? "s" : ""}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Configure the assignment details for the selected cases. Contracts will be generated automatically.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-4 py-4">
            {/* Assignment Type */}
            <div className="space-y-2">
              <Label>Assignment Type</Label>
              <RadioGroup
                value={assignmentType}
                onValueChange={(v) => setAssignmentType(v as "contingency" | "outright")}
                className="flex gap-4"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="contingency" id="contingency" />
                  <Label htmlFor="contingency" className="font-normal cursor-pointer">
                    Contingency
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="outright" id="outright" />
                  <Label htmlFor="outright" className="font-normal cursor-pointer">
                    Outright Purchase
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {/* Purchase Amount (only for outright) */}
            {assignmentType === "outright" && (
              <div className="space-y-2">
                <Label htmlFor="purchaseAmount">Purchase Amount</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                  <Input
                    id="purchaseAmount"
                    type="number"
                    value={purchaseAmount}
                    onChange={(e) => setPurchaseAmount(e.target.value)}
                    placeholder="0.00"
                    className="pl-7"
                  />
                </div>
              </div>
            )}

            {/* Deceased Creditor */}
            <div className="flex items-center space-x-2">
              <Checkbox
                id="deceasedCreditor"
                checked={isDeceasedCreditor}
                onCheckedChange={(checked) => setIsDeceasedCreditor(checked === true)}
              />
              <Label htmlFor="deceasedCreditor" className="font-normal cursor-pointer">
                Deceased creditor (requires additional documentation)
              </Label>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="approvalNotes">Notes (optional)</Label>
              <Textarea
                id="approvalNotes"
                value={approvalNotes}
                onChange={(e) => setApprovalNotes(e.target.value)}
                placeholder="Add any notes about this approval..."
                rows={3}
              />
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isApproving}>Cancel</AlertDialogCancel>
            <Button onClick={handleBatchApprove} disabled={isApproving}>
              {isApproving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Approving...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Approve Cases
                </>
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Send Reminder Dialog */}
      {organization && (
        <SendClientReminderDialog
          open={showReminderDialog}
          onOpenChange={setShowReminderDialog}
          organizationId={organization.id}
          organizationName={organization.name}
          organizationEmail={organization.contact_email}
          accountStatus={organization.account_status}
          caseCount={cases.length}
          pendingCaseCount={pendingCases.length}
        />
      )}

      {/* Archive Dialog */}
      {organization && (
        <ArchiveClientDialog
          open={showArchiveDialog}
          onOpenChange={setShowArchiveDialog}
          organizationId={organization.id}
          organizationName={organization.name}
          organizationEmail={organization.contact_email}
          onSuccess={handleArchiveSuccess}
        />
      )}
    </>
  );
}
