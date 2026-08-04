import { useState, useEffect } from "react";
import { useNavigate, useParams, useLocation, Link } from "react-router-dom";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Building2, Eye, CheckCircle, Package, MergeIcon } from "lucide-react";
import { BatchConsolidation } from "@/components/BatchConsolidation";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { ChevronRight, ArrowLeft } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface OrganizationData {
  id: string;
  name: string;
  contact_email: string;
}

interface PendingCase {
  id: string;
  case_number: string;
  debtor_name: string;
  original_judgment_amount: number;
  judgment_date: string;
  judgment_state: string;
  submitted_at: string;
  batch_id?: string | null;
  score: number;
  document_count: number;
  notes?: string;
  status: string;
}

export default function IntakeOrganizationReview() {
  const navigate = useNavigate();
  const location = useLocation();
  const { organizationId } = useParams<{ organizationId: string }>();
  
  // Get navigation source from location state
  const navSource = (location.state as { source?: string })?.source || 'new-clients';
  const [organization, setOrganization] = useState<OrganizationData | null>(null);
  const [cases, setCases] = useState<PendingCase[]>([]);
  const [selectedCaseIds, setSelectedCaseIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const [processing, setProcessing] = useState(false);

  // Approval fields
  const [assignmentType, setAssignmentType] = useState<'contingency' | 'outright'>('contingency');
  const [purchaseAmount, setPurchaseAmount] = useState<number>(0);
  const [isDeceasedCreditor, setIsDeceasedCreditor] = useState(false);
  const [creditorRepName, setCreditorRepName] = useState('');
  const [creditorRepTitle, setCreditorRepTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [batchesWithContracts, setBatchesWithContracts] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (organizationId) {
      fetchOrganizationData();
    }
  }, [organizationId]);

  const fetchOrganizationData = async () => {
    try {
      // Fetch organization
      const { data: orgData, error: orgError } = await supabase
        .from("organizations")
        .select("*")
        .eq("id", organizationId)
        .single();

      if (orgError) throw orgError;
      setOrganization(orgData);

      // Fetch ALL cases for this organization (not just pending_review)
      const { data: casesData, error: casesError } = await supabase
        .from("cases")
        .select("*")
        .eq("organization_id", organizationId)
        .order("submitted_at", { ascending: false });

      if (casesError) throw casesError;

      // Get document counts
      const caseIds = casesData?.map(c => c.id) || [];
      const { data: documentsData } = await supabase
        .from("documents")
        .select("case_id")
        .in("case_id", caseIds);

      const documentCounts = documentsData?.reduce((acc, doc) => {
        acc[doc.case_id] = (acc[doc.case_id] || 0) + 1;
        return acc;
      }, {} as Record<string, number>) || {};

      const casesWithScores = casesData?.map(c => ({
        ...c,
        score: calculateScore(c),
        document_count: documentCounts[c.id] || 0
      })) || [];

      casesWithScores.sort((a, b) => (b.score || 0) - (a.score || 0));
      setCases(casesWithScores);

      // Check for batches with multiple individual contracts that need consolidation
      const batchGroups: Record<string, string[]> = {};
      
      for (const caseItem of casesWithScores) {
        if (caseItem.batch_id && (caseItem.status === 'contract_pending' || caseItem.status === 'contract_signed')) {
          if (!batchGroups[caseItem.batch_id]) {
            batchGroups[caseItem.batch_id] = [];
          }
          batchGroups[caseItem.batch_id].push(caseItem.id);
        }
      }

      // Only keep batches with 2+ cases that might have individual contracts
      const batchesToCheck: Record<string, string[]> = {};
      for (const [batchId, caseIds] of Object.entries(batchGroups)) {
        if (caseIds.length >= 2) {
          // Check if these cases have individual contracts (not already consolidated)
          const { data: contracts } = await supabase
            .from('documents')
            .select('id, case_id, generation_method')
            .in('case_id', caseIds)
            .eq('document_type', 'assignment_of_judgment');

          const individualContracts = contracts?.filter(c => c.generation_method !== 'batch') || [];
          
          if (individualContracts.length >= 2) {
            batchesToCheck[batchId] = caseIds;
          }
        }
      }

      setBatchesWithContracts(batchesToCheck);
    } catch (error: any) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load organization data");
    } finally {
      setLoading(false);
    }
  };

  const calculateScore = (caseItem: any): number => {
    let score = 0;
    const amount = caseItem.original_judgment_amount;
    if (amount >= 10000) score += 25;
    else if (amount >= 5000) score += 20;
    else if (amount >= 2500) score += 15;
    else if (amount >= 1000) score += 10;
    else score += 5;

    const supportedStates = ['MI', 'IL', 'IN', 'MN', 'WI'];
    if (caseItem.judgment_state === 'MI') score += 20;
    else if (supportedStates.includes(caseItem.judgment_state)) score += 15;
    else score += 8;

    return Math.max(0, Math.min(100, Math.round(score)));
  };

  const getScoreBadge = (score: number) => {
    if (score >= 75) {
      return <Badge className="bg-green-600 text-white">{score} - Excellent</Badge>;
    } else if (score >= 55) {
      return <Badge className="bg-yellow-600 text-white">{score} - Good</Badge>;
    } else {
      return <Badge className="bg-red-600 text-white">{score} - Review</Badge>;
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedCaseIds(cases.map(c => c.id));
    } else {
      setSelectedCaseIds([]);
    }
  };

  const handleSelectCase = (caseId: string, checked: boolean) => {
    if (checked) {
      setSelectedCaseIds([...selectedCaseIds, caseId]);
    } else {
      setSelectedCaseIds(selectedCaseIds.filter(id => id !== caseId));
    }
  };

  const handleBatchApprove = async () => {
    if (selectedCaseIds.length === 0) return;
    setProcessing(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const selectedCases = cases.filter(c => selectedCaseIds.includes(c.id));

      // Get commission rate
      const commissionResponse = await supabase.functions.invoke("calculate-commission/" + organizationId);
      const commission = commissionResponse.data;

      // Update all selected cases
      const caseUpdatePromises = selectedCases.map(caseItem =>
        supabase
          .from("cases")
          .update({
            status: "contract_pending",
            approved_at: new Date().toISOString(),
            assigned_staff_id: user.id,
            pricing_plan_id: commission?.pricing_plan?.id,
            commission_rate_snapshot: commission?.commission_rate || 50,
            assignment_type: assignmentType,
            purchase_amount: assignmentType === 'outright' ? purchaseAmount : null,
            outright_purchase_price: assignmentType === 'outright' ? purchaseAmount : null,
            is_deceased_creditor: isDeceasedCreditor,
            creditor_representative_name: isDeceasedCreditor ? creditorRepName : null,
            creditor_representative_title: isDeceasedCreditor ? creditorRepTitle : null,
            notes: notes || caseItem.notes,
          })
          .eq("id", caseItem.id)
      );

      await Promise.all(caseUpdatePromises);

      // Update organization status to onboarding (move them downstream)
      if (organizationId) {
        const { error: orgError } = await supabase
          .from("organizations")
          .update({
            account_status: "onboarding",
            last_activity_at: new Date().toISOString(),
          })
          .eq("id", organizationId);

        if (orgError) {
          console.error("Error updating organization status:", orgError);
        }
      }

      // Generate contracts - find template by assignment type using ILIKE for flexibility
      const contractTemplateSearch = assignmentType === 'outright'
        ? '%Outright%'
        : '%Contingency%';

      // Try to find matching template by name pattern
      const { data: contractTemplates } = await supabase
        .from('document_templates')
        .select('id, name')
        .eq('document_type', 'assignment_of_judgment')
        .eq('is_active', true)
        .ilike('name', contractTemplateSearch);

      // Fallback: if no specific template found, get any active assignment template
      let mainTemplate = contractTemplates?.[0];
      if (!mainTemplate) {
        const { data: fallbackTemplate } = await supabase
          .from('document_templates')
          .select('id, name')
          .eq('document_type', 'assignment_of_judgment')
          .eq('is_active', true)
          .limit(1)
          .single();
        mainTemplate = fallbackTemplate;
      }

      if (mainTemplate) {
        console.log(`Using contract template: ${mainTemplate.name} (${mainTemplate.id})`);
        
        if (selectedCases.length > 1) {
          // Multi-case master contract
          await supabase.functions.invoke('generate-document', {
            body: {
              template_id: mainTemplate.id,
              case_id: selectedCases[0].id,
              override_fields: {
                related_case_ids: selectedCases.map(c => c.id),
                generation_method: 'batch'
              }
            }
          });
        } else {
          // Single case contract
          await supabase.functions.invoke('generate-document', {
            body: {
              template_id: mainTemplate.id,
              case_id: selectedCases[0].id
            }
          });
        }
      } else {
        console.error('No active assignment_of_judgment template found');
        toast.error('No contract template found. Please upload a contract template first.');
      }

      // Generate acknowledgment documents
      const { data: ackTemplate } = await supabase
        .from('document_templates')
        .select('id')
        .eq('document_type', 'acknowledgment_of_assignment')
        .eq('is_active', true)
        .single();

      if (ackTemplate) {
        const ackPromises = selectedCases.map(caseItem =>
          supabase.functions.invoke('generate-document', {
            body: {
              template_id: ackTemplate.id,
              case_id: caseItem.id
            }
          })
        );
        await Promise.all(ackPromises);
      }

      toast.success(`${selectedCases.length} case${selectedCases.length > 1 ? 's' : ''} approved successfully`);
      setShowApprovalDialog(false);
      navigate("/admin/intake");
    } catch (error: any) {
      console.error("Error approving cases:", error);
      toast.error(error.message || "Failed to approve cases");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  const pendingReviewCases = cases.filter(c => c.status === "pending_review");
  const otherCases = cases.filter(c => c.status !== "pending_review");

  // Get breadcrumb config based on source
  const getBreadcrumbConfig = () => {
    switch (navSource) {
      case 'intake-review':
        return { label: 'Case Submission Review', path: '/admin/intake' };
      case 'onboarding':
        return { label: 'Onboarding Pipeline', path: '/admin/onboarding-pipeline' };
      case 'client-directory':
        return { label: 'Client Directory', path: '/admin/client-directory' };
      case 'new-clients':
      default:
        return { label: 'New Clients Queue', path: '/admin/new-clients' };
    }
  };

  const breadcrumbConfig = getBreadcrumbConfig();

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        {/* Back Button + Breadcrumbs */}
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate(breadcrumbConfig.path)}
            className="gap-1"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link to={breadcrumbConfig.path}>{breadcrumbConfig.label}</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator><ChevronRight className="h-4 w-4" /></BreadcrumbSeparator>
              <BreadcrumbItem>
                <BreadcrumbPage>{organization?.name || 'Client Profile'}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Client Profile - {organization?.name}</h1>
            <p className="text-muted-foreground">View all cases and approve pending submissions</p>
          </div>
          {selectedCaseIds.length > 0 && (
            <Button onClick={() => setShowApprovalDialog(true)}>
              <CheckCircle className="h-4 w-4 mr-2" />
              Approve {selectedCaseIds.length} Case{selectedCaseIds.length > 1 ? 's' : ''}
            </Button>
          )}
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Building2 className="h-6 w-6 text-primary" />
              <div>
                <CardTitle>{organization?.name}</CardTitle>
                <p className="text-sm text-muted-foreground">{organization?.contact_email}</p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {cases.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Package className="h-12 w-12 text-muted-foreground mb-4 opacity-50" />
                <h3 className="font-semibold text-lg mb-2">No Cases Submitted Yet</h3>
                <p className="text-muted-foreground mb-4">
                  This client hasn't submitted any cases. Send them a reminder to get started.
                </p>
                <Button 
                  variant="outline"
                  onClick={() => {
                    if (organization) {
                      supabase.functions.invoke("send-client-reminder", {
                        body: {
                          organization_id: organization.id,
                          client_name: organization.name,
                          client_email: organization.contact_email,
                          reminder_type: "no_cases",
                        },
                      }).then(() => {
                        toast.success(`Reminder sent to ${organization.contact_email}`);
                      }).catch((err) => {
                        toast.error("Failed to send reminder");
                      });
                    }
                  }}
                >
                  Send Reminder Email
                </Button>
              </div>
            ) : (
              <>
                {/* Pending Review Cases */}
                {pendingReviewCases.length > 0 && (
                  <div className="mb-6">
                    <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                      <Badge className="bg-yellow-500">Pending Review</Badge>
                      {pendingReviewCases.length} case{pendingReviewCases.length > 1 ? 's' : ''} awaiting approval
                    </h3>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-12">
                            <Checkbox
                              checked={selectedCaseIds.length === pendingReviewCases.length && pendingReviewCases.length > 0}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setSelectedCaseIds(pendingReviewCases.map(c => c.id));
                                } else {
                                  setSelectedCaseIds([]);
                                }
                              }}
                            />
                          </TableHead>
                          <TableHead>Score</TableHead>
                          <TableHead>Case #</TableHead>
                          <TableHead>Debtor</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>State</TableHead>
                          <TableHead>Judgment Date</TableHead>
                          <TableHead>Documents</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pendingReviewCases.map((caseItem) => (
                          <TableRow key={caseItem.id}>
                            <TableCell>
                              <Checkbox
                                checked={selectedCaseIds.includes(caseItem.id)}
                                onCheckedChange={(checked) => handleSelectCase(caseItem.id, checked as boolean)}
                              />
                            </TableCell>
                            <TableCell>{getScoreBadge(caseItem.score)}</TableCell>
                            <TableCell className="font-mono text-sm">{caseItem.case_number}</TableCell>
                            <TableCell className="font-medium">{caseItem.debtor_name}</TableCell>
                            <TableCell>
                              ${caseItem.original_judgment_amount.toLocaleString('en-US', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2
                              })}
                            </TableCell>
                            <TableCell>{caseItem.judgment_state}</TableCell>
                            <TableCell>{new Date(caseItem.judgment_date).toLocaleDateString()}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{caseItem.document_count} docs</Badge>
                            </TableCell>
                            <TableCell>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => navigate(`/admin/intake/${organizationId}/case/${caseItem.id}`, { 
                                  state: { source: navSource, organizationId, organizationName: organization?.name } 
                                })}
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                Review
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}

                {/* Other Cases (not pending review) */}
                {otherCases.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                      All Other Cases
                      <Badge variant="outline">{otherCases.length}</Badge>
                    </h3>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Status</TableHead>
                          <TableHead>Case #</TableHead>
                          <TableHead>Debtor</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>State</TableHead>
                          <TableHead>Judgment Date</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {otherCases.map((caseItem) => (
                          <TableRow key={caseItem.id}>
                            <TableCell>
                              <Badge variant={caseItem.status === 'active' ? 'default' : 'secondary'}>
                                {caseItem.status.replace(/_/g, ' ')}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-mono text-sm">{caseItem.case_number}</TableCell>
                            <TableCell className="font-medium">{caseItem.debtor_name}</TableCell>
                            <TableCell>
                              ${caseItem.original_judgment_amount.toLocaleString('en-US', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2
                              })}
                            </TableCell>
                            <TableCell>{caseItem.judgment_state}</TableCell>
                            <TableCell>{new Date(caseItem.judgment_date).toLocaleDateString()}</TableCell>
                            <TableCell>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => navigate(`/admin/cases/${caseItem.id}`, { 
                                  state: { source: navSource, organizationId, organizationName: organization?.name } 
                                })}
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                View
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Batch Consolidation Section */}
        {Object.entries(batchesWithContracts).length > 0 && (
          <Card className="border-orange-200 bg-orange-50/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MergeIcon className="h-5 w-5 text-orange-600" />
                Batch Contract Consolidation Available
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                These approved batch cases have individual contracts that can be merged into master contracts
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.entries(batchesWithContracts).map(([batchId, caseIds]) => {
                const batchCases = cases.filter(c => caseIds.includes(c.id));
                const totalAmount = batchCases.reduce((sum, c) => sum + c.original_judgment_amount, 0);
                
                return (
                  <div key={batchId} className="space-y-2">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge className="bg-blue-600 text-white">
                        <Package className="h-3 w-3 mr-1" />
                        Batch {batchId.slice(0, 8)}
                      </Badge>
                      <span className="text-sm font-medium">
                        {caseIds.length} cases • ${totalAmount.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        })}
                      </span>
                    </div>
                    <BatchConsolidation
                      batchId={batchId}
                      caseIds={caseIds}
                      onConsolidated={() => {
                        fetchOrganizationData();
                        toast.success("Contracts consolidated successfully");
                      }}
                    />
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}

        <Dialog open={showApprovalDialog} onOpenChange={setShowApprovalDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Approve {selectedCaseIds.length} Case{selectedCaseIds.length > 1 ? 's' : ''}</DialogTitle>
              <DialogDescription>
                Configure approval settings for the selected cases
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Assignment Type</Label>
                <Select value={assignmentType} onValueChange={(v: any) => setAssignmentType(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="contingency">Contingency (Commission-based)</SelectItem>
                    <SelectItem value="outright">Outright Purchase</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {assignmentType === 'outright' && (
                <div className="space-y-2">
                  <Label>Purchase Amount</Label>
                  <Input
                    type="number"
                    value={purchaseAmount}
                    onChange={(e) => setPurchaseAmount(Number(e.target.value))}
                    placeholder="0.00"
                  />
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="deceased"
                    checked={isDeceasedCreditor}
                    onCheckedChange={(checked) => setIsDeceasedCreditor(checked as boolean)}
                  />
                  <Label htmlFor="deceased">Deceased Creditor (Estate Representative)</Label>
                </div>
              </div>

              {isDeceasedCreditor && (
                <>
                  <div className="space-y-2">
                    <Label>Representative Name</Label>
                    <Input
                      value={creditorRepName}
                      onChange={(e) => setCreditorRepName(e.target.value)}
                      placeholder="Full name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Representative Title</Label>
                    <Input
                      value={creditorRepTitle}
                      onChange={(e) => setCreditorRepTitle(e.target.value)}
                      placeholder="e.g., Executor, Personal Representative"
                    />
                  </div>
                </>
              )}

              <div className="space-y-2">
                <Label>Notes (Optional)</Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any notes about this approval..."
                  rows={3}
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowApprovalDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleBatchApprove} disabled={processing}>
                {processing ? "Approving..." : "Approve Cases"}
              </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </DashboardLayout>
  );
}
