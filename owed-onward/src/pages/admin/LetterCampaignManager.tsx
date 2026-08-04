import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Mail, CheckCircle, XCircle, Clock, Play, Trash2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

interface LetterCampaign {
  id: string;
  case_id: string;
  template_id: string;
  sequence_position: number;
  trigger_condition: string;
  status: string;
  scheduled_date: string;
  sent_at: string | null;
  document_id: string | null;
  approved_at: string | null;
  approved_by: string | null;
  skip_reason: string | null;
  metadata: any;
  case: {
    case_number: string;
    debtor_name: string;
  };
  template: {
    name: string;
    category: string;
  };
}

interface LetterSequence {
  id: string;
  name: string;
  description: string;
  trigger_type: string;
  trigger_value: string;
  sequence_order: number;
  is_active: boolean;
  auto_approve: boolean;
  days_after_trigger: number;
}

export default function LetterCampaignManager() {
  const navigate = useNavigate();
  const [campaigns, setCampaigns] = useState<LetterCampaign[]>([]);
  const [sequences, setSequences] = useState<LetterSequence[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCampaign, setSelectedCampaign] = useState<LetterCampaign | null>(null);
  const [isApproveDialogOpen, setIsApproveDialogOpen] = useState(false);
  const [isSkipDialogOpen, setIsSkipDialogOpen] = useState(false);
  const [skipReason, setSkipReason] = useState("");
  const [processing, setProcessing] = useState(false);
  const [runningProcessor, setRunningProcessor] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch campaigns
      const { data: campaignsData, error: campaignsError } = await supabase
        .from("letter_campaigns")
        .select(`
          *,
          case:cases(case_number, debtor_name),
          template:document_templates(name, category)
        `)
        .order("created_at", { ascending: false });

      if (campaignsError) throw campaignsError;
      setCampaigns(campaignsData || []);

      // Fetch sequences
      const { data: sequencesData, error: sequencesError } = await supabase
        .from("letter_sequences")
        .select("*")
        .order("sequence_order");

      if (sequencesError) throw sequencesError;
      setSequences(sequencesData || []);
    } catch (error: any) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load campaigns");
    } finally {
      setLoading(false);
    }
  };

  const runCampaignProcessor = async () => {
    setRunningProcessor(true);
    try {
      const { data, error } = await supabase.functions.invoke("process-letter-campaigns");

      if (error) throw error;

      toast.success(`Processor completed: ${data.campaigns_created} campaigns created`);
      fetchData();
    } catch (error: any) {
      console.error("Error running processor:", error);
      toast.error(error.message || "Failed to run campaign processor");
    } finally {
      setRunningProcessor(false);
    }
  };

  const handleApproveCampaign = async () => {
    if (!selectedCampaign) return;
    setProcessing(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Update campaign status
      const { error: updateError } = await supabase
        .from("letter_campaigns")
        .update({
          status: "approved",
          approved_at: new Date().toISOString(),
          approved_by: user.id,
        })
        .eq("id", selectedCampaign.id);

      if (updateError) throw updateError;

      toast.success("Campaign approved");
      setIsApproveDialogOpen(false);
      setSelectedCampaign(null);
      fetchData();
    } catch (error: any) {
      console.error("Error approving campaign:", error);
      toast.error(error.message || "Failed to approve campaign");
    } finally {
      setProcessing(false);
    }
  };

  const handleSkipCampaign = async () => {
    if (!selectedCampaign || !skipReason.trim()) {
      toast.error("Please provide a skip reason");
      return;
    }
    setProcessing(true);

    try {
      const { error } = await supabase
        .from("letter_campaigns")
        .update({
          status: "skipped",
          skip_reason: skipReason,
        })
        .eq("id", selectedCampaign.id);

      if (error) throw error;

      toast.success("Campaign skipped");
      setIsSkipDialogOpen(false);
      setSelectedCampaign(null);
      setSkipReason("");
      fetchData();
    } catch (error: any) {
      console.error("Error skipping campaign:", error);
      toast.error(error.message || "Failed to skip campaign");
    } finally {
      setProcessing(false);
    }
  };

  const generateDocument = async (campaign: LetterCampaign) => {
    setProcessing(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-document", {
        body: {
          case_id: campaign.case_id,
          template_id: campaign.template_id,
        },
      });

      if (error) throw error;

      // Update campaign with document ID
      await supabase
        .from("letter_campaigns")
        .update({
          document_id: data.document_id,
          status: "sent",
          sent_at: new Date().toISOString(),
        })
        .eq("id", campaign.id);

      toast.success("Letter generated successfully");
      fetchData();
    } catch (error: any) {
      console.error("Error generating document:", error);
      toast.error(error.message || "Failed to generate letter");
    } finally {
      setProcessing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      pending: { variant: "outline", icon: Clock },
      approved: { variant: "default", icon: CheckCircle },
      sent: { variant: "secondary", icon: Mail },
      skipped: { variant: "destructive", icon: XCircle },
    };
    const config = variants[status] || { variant: "outline", icon: Clock };
    const Icon = config.icon;
    return (
      <Badge variant={config.variant}>
        <Icon className="h-3 w-3 mr-1" />
        {status}
      </Badge>
    );
  };

  const pendingCampaigns = campaigns.filter((c) => c.status === "pending");
  const approvedCampaigns = campaigns.filter((c) => c.status === "approved");
  const sentCampaigns = campaigns.filter((c) => c.status === "sent");

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Letter Campaign Manager</h1>
          <Button onClick={runCampaignProcessor} disabled={runningProcessor}>
            <Play className="h-4 w-4 mr-2" />
            {runningProcessor ? "Processing..." : "Run Campaign Processor"}
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pendingCampaigns.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Approved</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{approvedCampaigns.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Sent</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{sentCampaigns.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Active Sequences</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{sequences.filter((s) => s.is_active).length}</div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="pending" className="space-y-6">
          <TabsList>
            <TabsTrigger value="pending">Pending ({pendingCampaigns.length})</TabsTrigger>
            <TabsTrigger value="approved">Approved ({approvedCampaigns.length})</TabsTrigger>
            <TabsTrigger value="sent">Sent ({sentCampaigns.length})</TabsTrigger>
            <TabsTrigger value="sequences">Sequences</TabsTrigger>
          </TabsList>

          <TabsContent value="pending">
            <Card>
              <CardHeader>
                <CardTitle>Campaigns Pending Review</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8">Loading...</div>
                ) : pendingCampaigns.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No pending campaigns. Run the processor to create new campaigns.
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Case</TableHead>
                        <TableHead>Debtor</TableHead>
                        <TableHead>Template</TableHead>
                        <TableHead>Sequence</TableHead>
                        <TableHead>Scheduled</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pendingCampaigns.map((campaign) => (
                        <TableRow key={campaign.id}>
                          <TableCell className="font-mono">{campaign.case.case_number}</TableCell>
                          <TableCell>{campaign.case.debtor_name}</TableCell>
                          <TableCell>{campaign.template.name}</TableCell>
                          <TableCell>#{campaign.sequence_position}</TableCell>
                          <TableCell>{new Date(campaign.scheduled_date).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                onClick={() => {
                                  setSelectedCampaign(campaign);
                                  setIsApproveDialogOpen(true);
                                }}
                              >
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedCampaign(campaign);
                                  setIsSkipDialogOpen(true);
                                }}
                              >
                                <XCircle className="h-3 w-3 mr-1" />
                                Skip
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

          <TabsContent value="approved">
            <Card>
              <CardHeader>
                <CardTitle>Approved Campaigns</CardTitle>
              </CardHeader>
              <CardContent>
                {approvedCampaigns.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">No approved campaigns</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Case</TableHead>
                        <TableHead>Debtor</TableHead>
                        <TableHead>Template</TableHead>
                        <TableHead>Scheduled</TableHead>
                        <TableHead>Approved</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {approvedCampaigns.map((campaign) => (
                        <TableRow key={campaign.id}>
                          <TableCell className="font-mono">{campaign.case.case_number}</TableCell>
                          <TableCell>{campaign.case.debtor_name}</TableCell>
                          <TableCell>{campaign.template.name}</TableCell>
                          <TableCell>{new Date(campaign.scheduled_date).toLocaleDateString()}</TableCell>
                          <TableCell>
                            {campaign.approved_at ? new Date(campaign.approved_at).toLocaleDateString() : "Auto"}
                          </TableCell>
                          <TableCell>
                            <Button
                              size="sm"
                              onClick={() => generateDocument(campaign)}
                              disabled={processing}
                            >
                              <Mail className="h-3 w-3 mr-1" />
                              Generate Letter
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="sent">
            <Card>
              <CardHeader>
                <CardTitle>Sent Letters</CardTitle>
              </CardHeader>
              <CardContent>
                {sentCampaigns.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">No sent letters yet</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Case</TableHead>
                        <TableHead>Debtor</TableHead>
                        <TableHead>Template</TableHead>
                        <TableHead>Sent Date</TableHead>
                        <TableHead>Document</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sentCampaigns.map((campaign) => (
                        <TableRow key={campaign.id}>
                          <TableCell className="font-mono">{campaign.case.case_number}</TableCell>
                          <TableCell>{campaign.case.debtor_name}</TableCell>
                          <TableCell>{campaign.template.name}</TableCell>
                          <TableCell>
                            {campaign.sent_at ? new Date(campaign.sent_at).toLocaleDateString() : "N/A"}
                          </TableCell>
                          <TableCell>
                            {campaign.document_id ? (
                              <Badge variant="secondary">Generated</Badge>
                            ) : (
                              <Badge variant="outline">No Document</Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="sequences">
            <Card>
              <CardHeader>
                <CardTitle>Letter Sequences</CardTitle>
              </CardHeader>
              <CardContent>
                {sequences.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">No sequences configured</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Trigger</TableHead>
                        <TableHead>Days After</TableHead>
                        <TableHead>Auto-Approve</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sequences.map((seq) => (
                        <TableRow key={seq.id}>
                          <TableCell>#{seq.sequence_order}</TableCell>
                          <TableCell className="font-medium">{seq.name}</TableCell>
                          <TableCell className="text-sm">
                            {seq.trigger_type}: {seq.trigger_value}
                          </TableCell>
                          <TableCell>{seq.days_after_trigger} days</TableCell>
                          <TableCell>
                            {seq.auto_approve ? (
                              <CheckCircle className="h-4 w-4 text-green-500" />
                            ) : (
                              <XCircle className="h-4 w-4 text-muted-foreground" />
                            )}
                          </TableCell>
                          <TableCell>
                            {seq.is_active ? (
                              <Badge variant="default">Active</Badge>
                            ) : (
                              <Badge variant="outline">Inactive</Badge>
                            )}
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

      <Dialog open={isApproveDialogOpen} onOpenChange={setIsApproveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Letter Campaign</DialogTitle>
            <DialogDescription>
              Are you sure you want to approve this letter campaign? It will be ready for generation.
            </DialogDescription>
          </DialogHeader>
          {selectedCampaign && (
            <div className="space-y-2 text-sm">
              <div><span className="font-semibold">Case:</span> {selectedCampaign.case.case_number}</div>
              <div><span className="font-semibold">Debtor:</span> {selectedCampaign.case.debtor_name}</div>
              <div><span className="font-semibold">Template:</span> {selectedCampaign.template.name}</div>
              <div><span className="font-semibold">Scheduled:</span> {new Date(selectedCampaign.scheduled_date).toLocaleDateString()}</div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsApproveDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleApproveCampaign} disabled={processing}>
              {processing ? "Approving..." : "Approve"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isSkipDialogOpen} onOpenChange={setIsSkipDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Skip Letter Campaign</DialogTitle>
            <DialogDescription>
              Provide a reason for skipping this campaign.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {selectedCampaign && (
              <div className="space-y-2 text-sm">
                <div><span className="font-semibold">Case:</span> {selectedCampaign.case.case_number}</div>
                <div><span className="font-semibold">Template:</span> {selectedCampaign.template.name}</div>
              </div>
            )}
            <div>
              <Label>Skip Reason</Label>
              <Textarea
                value={skipReason}
                onChange={(e) => setSkipReason(e.target.value)}
                placeholder="e.g., Debtor contacted us directly, Payment arrangement made, etc."
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsSkipDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSkipCampaign} disabled={processing || !skipReason.trim()}>
              {processing ? "Skipping..." : "Skip Campaign"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
