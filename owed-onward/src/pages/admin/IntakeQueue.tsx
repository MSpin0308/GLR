import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Building2, FileText, Eye, Package, XCircle, RotateCcw } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Separator } from "@/components/ui/separator";

interface OrganizationWithCases {
  id: string;
  name: string;
  contact_email: string;
  pending_count: number;
  total_amount: number;
  creditor_name: string;
  account_status: string;
  has_active_cases: boolean; // True if org has any active/settled/completed cases
  cases: PendingCase[];
}

interface PendingCase {
  id: string;
  case_number: string;
  debtor_name: string;
  original_judgment_amount: number;
  judgment_date: string;
  judgment_state: string;
  submitted_at: string;
  creditor_id: string;
  notes: string | null;
  batch_id?: string | null;
  score?: number;
  debtor_email?: string | null;
  debtor_phone?: string | null;
  debtor_address_line1?: string | null;
  debtor_city?: string | null;
  debtor_state?: string | null;
  debtor_zip_code?: string | null;
  court_name?: string | null;
  court_case_number?: string | null;
  has_original_judgment_copy?: boolean;
  previously_assigned?: boolean;
  is_default_judgment?: boolean;
  has_received_payments?: boolean;
  payments_received_amount?: number;
  has_bankruptcy_filing?: boolean;
  debtor_moved_out_of_country?: boolean;
  debtor_age_or_status?: string;
  attorney_represented?: boolean;
  judgment_against_business?: boolean;
  screening_notes?: string;
  assignment_type?: string;
  document_count?: number;
  withdrawal_reason?: string | null;
  withdrawn_at?: string | null;
}

export default function IntakeQueue() {
  const navigate = useNavigate();
  const [organizations, setOrganizations] = useState<OrganizationWithCases[]>([]);
  const [withdrawnCases, setWithdrawnCases] = useState<PendingCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrgs, setExpandedOrgs] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState("pending");

  useEffect(() => {
    fetchOrganizationsWithPendingCases();
    fetchWithdrawnCases();
  }, []);

  const fetchWithdrawnCases = async () => {
    try {
      const { data, error } = await supabase
        .from("cases")
        .select(`
          *,
          organizations!cases_organization_id_fkey(name),
          profiles!cases_creditor_id_fkey(full_name)
        `)
        .eq("status", "withdrawn")
        .order("withdrawn_at", { ascending: false });

      if (error) throw error;
      setWithdrawnCases(data || []);
    } catch (error: any) {
      console.error("Error fetching withdrawn cases:", error);
    }
  };

  const handleRestoreCase = async (caseId: string) => {
    try {
      const { error } = await supabase
        .from("cases")
        .update({
          status: "pending_review",
          withdrawal_reason: null,
          withdrawn_at: null,
        })
        .eq("id", caseId);

      if (error) throw error;

      toast.success("Case restored to pending review");
      fetchOrganizationsWithPendingCases();
      fetchWithdrawnCases();
    } catch (error: any) {
      console.error("Error restoring case:", error);
      toast.error("Failed to restore case");
    }
  };

  const calculateScore = (caseItem: PendingCase): number => {
    let score = 0;
    
    // 1. Judgment Amount (0-25 points)
    const amount = caseItem.original_judgment_amount;
    if (amount >= 10000) score += 25;
    else if (amount >= 5000) score += 20;
    else if (amount >= 2500) score += 15;
    else if (amount >= 1000) score += 10;
    else score += 5;
    
    // 2. State (0-20 points)
    const supportedStates = ['MI', 'IL', 'IN', 'MN', 'WI'];
    if (caseItem.judgment_state === 'MI') score += 20;
    else if (supportedStates.includes(caseItem.judgment_state)) score += 15;
    else score += 8;
    
    // 3. Judgment Freshness (0-20 points)
    const judgmentDate = new Date(caseItem.judgment_date);
    const yearsOld = (Date.now() - judgmentDate.getTime()) / (1000 * 60 * 60 * 24 * 365);
    if (yearsOld <= 1) score += 20;
    else if (yearsOld <= 2) score += 16;
    else if (yearsOld <= 3) score += 12;
    else if (yearsOld <= 5) score += 8;
    else score += 4;
    
    // 4. Data Completeness (0-15 points)
    let completeness = 0;
    if (caseItem.debtor_email) completeness += 3;
    if (caseItem.debtor_phone) completeness += 3;
    if (caseItem.debtor_address_line1) completeness += 3;
    if (caseItem.court_name) completeness += 3;
    if (caseItem.court_case_number) completeness += 3;
    score += completeness;
    
    // 5. Pre-Screening Questions (0-20 points)
    let screeningScore = 20;
    if (caseItem.previously_assigned === true) screeningScore -= 15;
    if (caseItem.has_bankruptcy_filing === true) screeningScore -= 12;
    if (caseItem.debtor_moved_out_of_country === true) screeningScore -= 10;
    
    if (caseItem.debtor_age_or_status) {
      const ageStatus = caseItem.debtor_age_or_status.toLowerCase();
      if (ageStatus.includes('deceased') || ageStatus.includes('dead')) screeningScore -= 8;
      else if (ageStatus.includes('70') || ageStatus.includes('80') || ageStatus.includes('90')) screeningScore -= 5;
    }
    
    if (caseItem.has_original_judgment_copy === false) screeningScore -= 1;
    if (caseItem.has_received_payments === true) screeningScore -= 2;
    if (caseItem.is_default_judgment === true) screeningScore += 2;
    if (caseItem.judgment_against_business === true) screeningScore += 1;
    
    score += Math.max(0, screeningScore);
    return Math.max(0, Math.min(100, Math.round(score)));
  };

  const getScoreBadge = (score: number) => {
    if (score >= 75) {
      return (
        <Badge className="bg-green-600 hover:bg-green-700 text-white">
          {score} - Excellent
        </Badge>
      );
    } else if (score >= 55) {
      return (
        <Badge className="bg-yellow-600 hover:bg-yellow-700 text-white">
          {score} - Good
        </Badge>
      );
    } else {
      return (
        <Badge className="bg-red-600 hover:bg-red-700 text-white">
          {score} - Review
        </Badge>
      );
    }
  };

  const fetchOrganizationsWithPendingCases = async () => {
    try {
      // Get all pending cases with organization and creditor info
      const { data: casesData, error: casesError } = await supabase
        .from("cases")
        .select(`
          *,
          organizations!cases_organization_id_fkey(
            id,
            name,
            contact_email,
            account_status
          ),
          profiles!cases_creditor_id_fkey(
            full_name
          )
        `)
        .eq("status", "pending_review")
        .order("submitted_at", { ascending: true });

      if (casesError) throw casesError;

      // Get document counts for each case
      const caseIds = casesData?.map(c => c.id) || [];
      const { data: documentsData } = await supabase
        .from("documents")
        .select("case_id")
        .in("case_id", caseIds);

      const documentCounts = documentsData?.reduce((acc, doc) => {
        acc[doc.case_id] = (acc[doc.case_id] || 0) + 1;
        return acc;
      }, {} as Record<string, number>) || {};

      // Get all organization IDs to check for active cases
      const orgIds = [...new Set(casesData?.map(c => c.organizations?.id).filter(Boolean) || [])];
      
      // Check which organizations have any active/settled/closed cases (not just pending)
      const activeStatuses: ("active" | "settled" | "closed" | "contract_pending" | "contract_signed" | "acknowledgment_pending" | "awaiting_notarization" | "notarization_uploaded")[] = 
        ['active', 'settled', 'closed', 'contract_pending', 'contract_signed', 'acknowledgment_pending', 'awaiting_notarization', 'notarization_uploaded'];
      const { data: activeCasesData } = await supabase
        .from("cases")
        .select("organization_id")
        .in("organization_id", orgIds)
        .in("status", activeStatuses);
      
      // Create a set of org IDs that have at least one active case
      const orgsWithActiveCases = new Set(activeCasesData?.map(c => c.organization_id) || []);

      // Group cases by organization
      const orgMap = new Map<string, OrganizationWithCases>();

      casesData?.forEach((caseItem: any) => {
        const org = caseItem.organizations;
        const creditor = caseItem.profiles;
        
        if (!org) return;

        const caseWithScore = {
          ...caseItem,
          score: calculateScore(caseItem),
          document_count: documentCounts[caseItem.id] || 0
        };

        if (!orgMap.has(org.id)) {
          orgMap.set(org.id, {
            id: org.id,
            name: org.name,
            contact_email: org.contact_email,
            account_status: org.account_status || 'unknown',
            has_active_cases: orgsWithActiveCases.has(org.id),
            creditor_name: creditor?.full_name || 'Unknown',
            pending_count: 0,
            total_amount: 0,
            cases: []
          });
        }

        const orgData = orgMap.get(org.id)!;
        orgData.cases.push(caseWithScore);
        orgData.pending_count++;
        orgData.total_amount += Number(caseItem.original_judgment_amount);
      });

      // Sort cases within each organization by batch first, then by score
      orgMap.forEach(org => {
        org.cases.sort((a, b) => {
          // Group batches together
          if (a.batch_id && b.batch_id && a.batch_id === b.batch_id) {
            return (b.score || 0) - (a.score || 0);
          }
          if (a.batch_id && !b.batch_id) return -1;
          if (!a.batch_id && b.batch_id) return 1;
          return (b.score || 0) - (a.score || 0);
        });
      });

      const orgsArray = Array.from(orgMap.values());
      // Sort organizations by pending count (most cases first)
      orgsArray.sort((a, b) => b.pending_count - a.pending_count);

      setOrganizations(orgsArray);
    } catch (error: any) {
      console.error("Error fetching organizations:", error);
      toast.error("Failed to load intake queue");
    } finally {
      setLoading(false);
    }
  };

  const toggleOrganization = (orgId: string) => {
    setExpandedOrgs(prev => 
      prev.includes(orgId) 
        ? prev.filter(id => id !== orgId)
        : [...prev, orgId]
    );
  };

  const handleReviewCase = (caseId: string, orgId: string, orgName: string) => {
    navigate(`/admin/intake/${orgId}/case/${caseId}`, { 
      state: { source: 'intake', organizationName: orgName } 
    });
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Pending Case Reviews</h1>
          <p className="text-muted-foreground">Review and approve pending case submissions from all clients (new and active)</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="pending" className="gap-2">
              <FileText className="h-4 w-4" />
              Pending Review
              {organizations.length > 0 && (
                <Badge variant="secondary" className="ml-1">
                  {organizations.reduce((sum, org) => sum + org.pending_count, 0)}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="withdrawn" className="gap-2">
              <XCircle className="h-4 w-4" />
              Withdrawn
              {withdrawnCases.length > 0 && (
                <Badge variant="outline" className="ml-1">
                  {withdrawnCases.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending">
            <Card>
              <CardHeader>
                <CardTitle>Organizations with Pending Cases</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Review and approve cases grouped by client organization
                </p>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Loading intake queue...
                  </div>
                ) : organizations.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No pending cases</p>
                    <p className="text-sm mt-2">All cases have been reviewed</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {organizations.map((org) => (
                      <Card key={org.id} className="border-2">
                        <Collapsible
                          open={expandedOrgs.includes(org.id)}
                          onOpenChange={() => toggleOrganization(org.id)}
                        >
                          <CollapsibleTrigger className="w-full">
                            <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                  {expandedOrgs.includes(org.id) ? (
                                    <ChevronDown className="h-5 w-5 text-muted-foreground" />
                                  ) : (
                                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                                  )}
                                  <Building2 className="h-5 w-5 text-primary" />
                                  <div className="text-left">
                                    <div className="flex items-center gap-2">
                                      <h3 className="text-lg font-semibold">{org.name}</h3>
                                      {org.has_active_cases ? (
                                        <Badge className="bg-green-500/10 text-green-500 text-xs">Active Client</Badge>
                                      ) : (
                                        <Badge className="bg-blue-500/10 text-blue-500 text-xs">New Client</Badge>
                                      )}
                                    </div>
                                    <p className="text-sm text-muted-foreground">
                                      {org.creditor_name} • {org.contact_email}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-4">
                                  <div className="text-right">
                                    <Badge variant="secondary" className="text-base">
                                      {org.pending_count} {org.pending_count === 1 ? 'Case' : 'Cases'}
                                    </Badge>
                                    <p className="text-sm text-muted-foreground mt-1">
                                      Total: ${org.total_amount.toLocaleString('en-US', {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2
                                      })}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </CardHeader>
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <CardContent>
                              <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead>Type</TableHead>
                                    <TableHead>Score</TableHead>
                                    <TableHead>Case #</TableHead>
                                    <TableHead>Debtor</TableHead>
                                    <TableHead>Amount</TableHead>
                                    <TableHead>State</TableHead>
                                    <TableHead>Judgment Date</TableHead>
                                    <TableHead>Documents</TableHead>
                                    <TableHead>Submitted</TableHead>
                                    <TableHead>Actions</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {(() => {
                                    const groupedCases: Record<string, PendingCase[]> = {};
                                    const individualCases: PendingCase[] = [];
                                    
                                    org.cases.forEach(caseItem => {
                                      if (caseItem.batch_id) {
                                        if (!groupedCases[caseItem.batch_id]) {
                                          groupedCases[caseItem.batch_id] = [];
                                        }
                                        groupedCases[caseItem.batch_id].push(caseItem);
                                      } else {
                                        individualCases.push(caseItem);
                                      }
                                    });

                                    const rows: JSX.Element[] = [];
                                    
                                    // Render batches
                                    Object.entries(groupedCases).forEach(([batchId, batchCases]) => {
                                      const totalAmount = batchCases.reduce((sum, c) => sum + c.original_judgment_amount, 0);
                                      const avgScore = Math.round(batchCases.reduce((sum, c) => sum + (c.score || 0), 0) / batchCases.length);
                                      
                                      rows.push(
                                        <TableRow key={`batch-${batchId}`} className="bg-blue-50/50 hover:bg-blue-100/50">
                                          <TableCell>
                                            <Badge className="bg-blue-600 hover:bg-blue-700 text-white">
                                              <Package className="h-3 w-3 mr-1" />
                                              Batch
                                            </Badge>
                                          </TableCell>
                                          <TableCell>
                                            {getScoreBadge(avgScore)}
                                          </TableCell>
                                          <TableCell className="font-mono text-sm font-semibold">
                                            {batchCases.length} Cases
                                          </TableCell>
                                          <TableCell className="font-medium">
                                            Multiple Debtors
                                          </TableCell>
                                          <TableCell className="font-semibold">
                                            ${totalAmount.toLocaleString('en-US', {
                                              minimumFractionDigits: 2,
                                              maximumFractionDigits: 2
                                            })}
                                          </TableCell>
                                          <TableCell>-</TableCell>
                                          <TableCell>-</TableCell>
                                          <TableCell>
                                            <Badge variant="outline">
                                              {batchCases.reduce((sum, c) => sum + (c.document_count || 0), 0)} docs
                                            </Badge>
                                          </TableCell>
                                          <TableCell>
                                            {new Date(batchCases[0].submitted_at).toLocaleDateString()}
                                          </TableCell>
                                          <TableCell>
                                            <Button
                                              size="sm"
                                              onClick={() => navigate(`/admin/intake/${org.id}`)}
                                              className="bg-blue-600 hover:bg-blue-700"
                                            >
                                              <Eye className="h-4 w-4 mr-2" />
                                              Review Batch
                                            </Button>
                                          </TableCell>
                                        </TableRow>
                                      );
                                      
                                      // Show individual cases in batch (indented)
                                      batchCases.forEach(caseItem => {
                                        rows.push(
                                          <TableRow key={caseItem.id} className="bg-blue-50/20">
                                            <TableCell className="pl-8">
                                              <div className="w-4 h-4 border-l-2 border-b-2 border-blue-300"></div>
                                            </TableCell>
                                            <TableCell>
                                              {getScoreBadge(caseItem.score || 0)}
                                            </TableCell>
                                            <TableCell className="font-mono text-sm">
                                              {caseItem.case_number}
                                            </TableCell>
                                            <TableCell>{caseItem.debtor_name}</TableCell>
                                            <TableCell>
                                              ${caseItem.original_judgment_amount.toLocaleString('en-US', {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2
                                              })}
                                            </TableCell>
                                            <TableCell>{caseItem.judgment_state}</TableCell>
                                            <TableCell>
                                              {new Date(caseItem.judgment_date).toLocaleDateString()}
                                            </TableCell>
                                            <TableCell>
                                              <Badge variant="outline">{caseItem.document_count || 0} docs</Badge>
                                            </TableCell>
                                            <TableCell>
                                              {new Date(caseItem.submitted_at).toLocaleDateString()}
                                            </TableCell>
                                            <TableCell>
                                              <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleReviewCase(caseItem.id, org.id, org.name)}
                                              >
                                                <Eye className="h-4 w-4" />
                                              </Button>
                                            </TableCell>
                                          </TableRow>
                                        );
                                      });
                                    });
                                    
                                    // Render individual cases
                                    individualCases.forEach(caseItem => {
                                      rows.push(
                                        <TableRow key={caseItem.id}>
                                          <TableCell>
                                            <Badge variant="outline">Single</Badge>
                                          </TableCell>
                                          <TableCell>
                                            {getScoreBadge(caseItem.score || 0)}
                                          </TableCell>
                                          <TableCell className="font-mono text-sm">
                                            {caseItem.case_number}
                                          </TableCell>
                                          <TableCell className="font-medium">{caseItem.debtor_name}</TableCell>
                                          <TableCell>
                                            ${caseItem.original_judgment_amount.toLocaleString('en-US', {
                                              minimumFractionDigits: 2,
                                              maximumFractionDigits: 2
                                            })}
                                          </TableCell>
                                          <TableCell>{caseItem.judgment_state}</TableCell>
                                          <TableCell>
                                            {new Date(caseItem.judgment_date).toLocaleDateString()}
                                          </TableCell>
                                          <TableCell>
                                            <Badge variant="outline">{caseItem.document_count || 0} docs</Badge>
                                          </TableCell>
                                          <TableCell>
                                            {new Date(caseItem.submitted_at).toLocaleDateString()}
                                          </TableCell>
                                          <TableCell>
                                            <Button
                                              size="sm"
                                              onClick={() => handleReviewCase(caseItem.id, org.id, org.name)}
                                            >
                                              <Eye className="h-4 w-4 mr-2" />
                                              Review
                                            </Button>
                                          </TableCell>
                                        </TableRow>
                                      );
                                    });

                                    return rows;
                                  })()}
                                </TableBody>
                              </Table>
                              <Separator className="my-4" />
                              <div className="flex items-center justify-between text-sm text-muted-foreground">
                                <div className="flex items-center gap-4">
                                  <span className="flex items-center gap-2">
                                    <Badge className="bg-blue-600 text-white text-xs">Batch</Badge>
                                    = Batch submission
                                  </span>
                                  <span className="flex items-center gap-2">
                                    <Badge variant="outline" className="text-xs">Single</Badge>
                                    = Single case
                                  </span>
                                </div>
                                <Button
                                  variant="outline"
                                  onClick={() => navigate(`/admin/intake/${org.id}`)}
                                >
                                  Review All {org.pending_count} Cases
                                </Button>
                              </div>
                            </CardContent>
                          </CollapsibleContent>
                        </Collapsible>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="withdrawn">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <XCircle className="h-5 w-5 text-yellow-600" />
                  Withdrawn Cases
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Cases withdrawn by clients before review completion
                </p>
              </CardHeader>
              <CardContent>
                {withdrawnCases.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <XCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No withdrawn cases</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Case #</TableHead>
                        <TableHead>Debtor</TableHead>
                        <TableHead>Organization</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Withdrawn At</TableHead>
                        <TableHead>Withdrawal Reason</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {withdrawnCases.map((caseItem: any) => (
                        <TableRow key={caseItem.id}>
                          <TableCell className="font-mono text-sm">
                            {caseItem.case_number}
                          </TableCell>
                          <TableCell className="font-medium">
                            {caseItem.debtor_name}
                          </TableCell>
                          <TableCell>
                            {caseItem.organizations?.name || 'Unknown'}
                          </TableCell>
                          <TableCell>
                            ${caseItem.original_judgment_amount.toLocaleString('en-US', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2
                            })}
                          </TableCell>
                          <TableCell>
                            {caseItem.withdrawn_at 
                              ? new Date(caseItem.withdrawn_at).toLocaleString()
                              : 'N/A'}
                          </TableCell>
                          <TableCell>
                            <div className="max-w-xs">
                              {caseItem.withdrawal_reason ? (
                                <span className="text-sm text-muted-foreground italic">
                                  "{caseItem.withdrawal_reason}"
                                </span>
                              ) : (
                                <span className="text-sm text-muted-foreground">No reason provided</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleRestoreCase(caseItem.id)}
                              >
                                <RotateCcw className="h-4 w-4 mr-2" />
                                Restore
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => navigate(`/admin/intake/${caseItem.organization_id}/case/${caseItem.id}`)}
                              >
                                <Eye className="h-4 w-4" />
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
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
