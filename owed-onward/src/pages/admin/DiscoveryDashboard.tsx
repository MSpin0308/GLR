import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Plus, FileText, Calendar, Clock, AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { format, addDays, isPast, isWithinInterval } from "date-fns";

const discoveryTypes = [
  { value: "interrogatories", label: "Written Interrogatories" },
  { value: "debtor_examination", label: "Debtor Examination" },
  { value: "subpoena_duces_tecum", label: "Subpoena Duces Tecum" },
  { value: "turnover_order", label: "Turnover Order" },
  { value: "show_cause", label: "Order to Show Cause" }
];

const statusConfig: Record<string, { label: string; color: string }> = {
  draft: { label: "Draft", color: "bg-gray-100 text-gray-800" },
  sent: { label: "Sent", color: "bg-blue-100 text-blue-800" },
  pending_response: { label: "Pending Response", color: "bg-yellow-100 text-yellow-800" },
  response_received: { label: "Response Received", color: "bg-green-100 text-green-800" },
  completed: { label: "Completed", color: "bg-emerald-100 text-emerald-800" },
  overdue: { label: "Overdue", color: "bg-red-100 text-red-800" },
  cancelled: { label: "Cancelled", color: "bg-gray-100 text-gray-800" }
};

export default function DiscoveryDashboard() {
  const { caseId } = useParams<{ caseId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newRequest, setNewRequest] = useState({
    discovery_type: "",
    target_entity: "",
    target_type: "debtor",
    court_hearing_date: "",
    court_hearing_location: "",
    notes: ""
  });

  // Fetch case data
  const { data: caseData } = useQuery({
    queryKey: ["case", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cases")
        .select("*")
        .eq("id", caseId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!caseId
  });

  // Fetch discovery requests
  const { data: requests, isLoading } = useQuery({
    queryKey: ["discovery-requests", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("discovery_requests")
        .select("*, documents(*)")
        .eq("case_id", caseId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!caseId
  });

  // Fetch templates for the case's state
  const { data: templates } = useQuery({
    queryKey: ["discovery-templates", caseData?.judgment_state],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("document_templates")
        .select("*")
        .eq("category", "discovery")
        .eq("is_active", true)
        .or(`state.eq.${caseData?.judgment_state},state.is.null`);
      if (error) throw error;
      return data;
    },
    enabled: !!caseData?.judgment_state
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (request: typeof newRequest) => {
      const { data: userData } = await supabase.auth.getUser();
      
      // Calculate response due date (30 days for most discovery)
      const responseDue = addDays(new Date(), 30);
      
      const { data, error } = await supabase
        .from("discovery_requests")
        .insert({
          case_id: caseId,
          discovery_type: request.discovery_type,
          target_entity: request.target_entity || caseData?.debtor_name,
          target_type: request.target_type,
          court_hearing_date: request.court_hearing_date || null,
          court_hearing_location: request.court_hearing_location || null,
          notes: request.notes || null,
          response_due_date: responseDue.toISOString().split('T')[0],
          created_by: userData.user?.id
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["discovery-requests", caseId] });
      setCreateDialogOpen(false);
      setNewRequest({
        discovery_type: "",
        target_entity: "",
        target_type: "debtor",
        court_hearing_date: "",
        court_hearing_location: "",
        notes: ""
      });
      toast.success("Discovery request created");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to create request");
    }
  });

  // Update status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status, additionalFields }: { id: string; status: string; additionalFields?: Record<string, any> }) => {
      const { error } = await supabase
        .from("discovery_requests")
        .update({ status, ...additionalFields })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["discovery-requests", caseId] });
      toast.success("Status updated");
    }
  });

  const getUpcomingDeadlines = () => {
    if (!requests) return [];
    const now = new Date();
    const weekFromNow = addDays(now, 7);
    
    return requests.filter(r => {
      if (!r.response_due_date || r.status === "completed" || r.status === "cancelled") return false;
      const dueDate = new Date(r.response_due_date);
      return isWithinInterval(dueDate, { start: now, end: weekFromNow }) || isPast(dueDate);
    });
  };

  const upcomingDeadlines = getUpcomingDeadlines();

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => navigate(`/admin/case/${caseId}`)}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Case
              </Button>
            </div>
            <h1 className="text-3xl font-bold mt-2">Post-Judgment Discovery</h1>
            <p className="text-muted-foreground">
              Case #{caseData?.case_number} - {caseData?.debtor_name}
            </p>
          </div>
          
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                New Discovery Request
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Create Discovery Request</DialogTitle>
                <DialogDescription>
                  Generate and track post-judgment discovery documents
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4 py-4">
                <div>
                  <Label>Discovery Type</Label>
                  <Select
                    value={newRequest.discovery_type}
                    onValueChange={(v) => setNewRequest(prev => ({ ...prev, discovery_type: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type..." />
                    </SelectTrigger>
                    <SelectContent>
                      {discoveryTypes.map(type => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label>Target Type</Label>
                  <Select
                    value={newRequest.target_type}
                    onValueChange={(v) => setNewRequest(prev => ({ ...prev, target_type: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="debtor">Debtor</SelectItem>
                      <SelectItem value="employer">Employer</SelectItem>
                      <SelectItem value="bank">Bank/Financial Institution</SelectItem>
                      <SelectItem value="third_party">Third Party</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label>Target Name (if not debtor)</Label>
                  <Input
                    placeholder={caseData?.debtor_name || "Enter name..."}
                    value={newRequest.target_entity}
                    onChange={(e) => setNewRequest(prev => ({ ...prev, target_entity: e.target.value }))}
                  />
                </div>
                
                {(newRequest.discovery_type === "debtor_examination" || newRequest.discovery_type === "show_cause") && (
                  <>
                    <div>
                      <Label>Hearing Date</Label>
                      <Input
                        type="datetime-local"
                        value={newRequest.court_hearing_date}
                        onChange={(e) => setNewRequest(prev => ({ ...prev, court_hearing_date: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Label>Hearing Location</Label>
                      <Input
                        placeholder="Courtroom number, address..."
                        value={newRequest.court_hearing_location}
                        onChange={(e) => setNewRequest(prev => ({ ...prev, court_hearing_location: e.target.value }))}
                      />
                    </div>
                  </>
                )}
                
                <div>
                  <Label>Notes</Label>
                  <Textarea
                    placeholder="Additional notes..."
                    value={newRequest.notes}
                    onChange={(e) => setNewRequest(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>
              
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={() => createMutation.mutate(newRequest)}
                  disabled={!newRequest.discovery_type || createMutation.isPending}
                >
                  {createMutation.isPending ? "Creating..." : "Create Request"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Deadline Alerts */}
        {upcomingDeadlines.length > 0 && (
          <Card className="border-yellow-500">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-yellow-700">
                <AlertTriangle className="h-5 w-5" />
                Upcoming Deadlines
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {upcomingDeadlines.map(req => {
                  const isOverdue = isPast(new Date(req.response_due_date));
                  return (
                    <div 
                      key={req.id}
                      className={`flex items-center justify-between p-2 rounded-lg ${
                        isOverdue ? "bg-red-50" : "bg-yellow-50"
                      }`}
                    >
                      <div>
                        <p className="font-medium">
                          {discoveryTypes.find(t => t.value === req.discovery_type)?.label}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {req.target_entity || caseData?.debtor_name}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge variant={isOverdue ? "destructive" : "secondary"}>
                          {isOverdue ? "OVERDUE" : "Due Soon"}
                        </Badge>
                        <p className="text-sm mt-1">
                          {format(new Date(req.response_due_date), "MMM d, yyyy")}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabs */}
        <Tabs defaultValue="all">
          <TabsList>
            <TabsTrigger value="all">All Requests</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-4">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Type</TableHead>
                      <TableHead>Target</TableHead>
                      <TableHead>Sent</TableHead>
                      <TableHead>Due</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          Loading...
                        </TableCell>
                      </TableRow>
                    ) : requests && requests.length > 0 ? (
                      requests.map((req) => {
                        const statusInfo = statusConfig[req.status] || statusConfig.draft;
                        return (
                          <TableRow key={req.id}>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <FileText className="h-4 w-4 text-muted-foreground" />
                                {discoveryTypes.find(t => t.value === req.discovery_type)?.label}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div>
                                <p className="font-medium">{req.target_entity || caseData?.debtor_name}</p>
                                <p className="text-xs text-muted-foreground capitalize">{req.target_type}</p>
                              </div>
                            </TableCell>
                            <TableCell>
                              {req.sent_date ? format(new Date(req.sent_date), "MMM d, yyyy") : "-"}
                            </TableCell>
                            <TableCell>
                              {req.response_due_date ? (
                                <div className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  {format(new Date(req.response_due_date), "MMM d, yyyy")}
                                </div>
                              ) : "-"}
                            </TableCell>
                            <TableCell>
                              <Badge className={statusInfo.color}>{statusInfo.label}</Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                {req.status === "draft" && (
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={() => updateStatusMutation.mutate({ 
                                      id: req.id, 
                                      status: "sent",
                                      additionalFields: { sent_date: new Date().toISOString().split('T')[0] }
                                    })}
                                  >
                                    Mark Sent
                                  </Button>
                                )}
                                {req.status === "sent" && (
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={() => updateStatusMutation.mutate({ 
                                      id: req.id, 
                                      status: "pending_response" 
                                    })}
                                  >
                                    Awaiting Response
                                  </Button>
                                )}
                                {(req.status === "pending_response" || req.status === "overdue") && (
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={() => updateStatusMutation.mutate({ 
                                      id: req.id, 
                                      status: "response_received",
                                      additionalFields: { response_received_date: new Date().toISOString().split('T')[0] }
                                    })}
                                  >
                                    <CheckCircle2 className="h-3 w-3 mr-1" />
                                    Response Received
                                  </Button>
                                )}
                                {req.status === "response_received" && (
                                  <Button 
                                    size="sm" 
                                    variant="default"
                                    onClick={() => updateStatusMutation.mutate({ 
                                      id: req.id, 
                                      status: "completed" 
                                    })}
                                  >
                                    Complete
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                          No discovery requests yet. Create one to get started.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pending" className="mt-4">
            <Card>
              <CardContent className="p-6">
                {requests?.filter(r => !["completed", "cancelled"].includes(r.status)).length ? (
                  <div className="space-y-3">
                    {requests
                      .filter(r => !["completed", "cancelled"].includes(r.status))
                      .map(req => (
                        <div key={req.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <p className="font-medium">
                              {discoveryTypes.find(t => t.value === req.discovery_type)?.label}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {req.target_entity || caseData?.debtor_name}
                            </p>
                          </div>
                          <Badge className={statusConfig[req.status]?.color}>
                            {statusConfig[req.status]?.label}
                          </Badge>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground">No pending requests</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="completed" className="mt-4">
            <Card>
              <CardContent className="p-6">
                {requests?.filter(r => r.status === "completed").length ? (
                  <div className="space-y-3">
                    {requests
                      .filter(r => r.status === "completed")
                      .map(req => (
                        <div key={req.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <p className="font-medium">
                              {discoveryTypes.find(t => t.value === req.discovery_type)?.label}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Completed {req.response_received_date ? format(new Date(req.response_received_date), "MMM d, yyyy") : ""}
                            </p>
                          </div>
                          <CheckCircle2 className="h-5 w-5 text-green-600" />
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground">No completed requests</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Available Templates */}
        <Card>
          <CardHeader>
            <CardTitle>Available Templates ({caseData?.judgment_state || ""})</CardTitle>
            <CardDescription>
              Discovery templates for {caseData?.judgment_state || "this"} jurisdiction
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {templates?.map(template => (
                <div key={template.id} className="p-3 border rounded-lg">
                  <div className="flex items-start gap-2">
                    <FileText className="h-4 w-4 mt-0.5 text-muted-foreground" />
                    <div>
                      <p className="font-medium text-sm">{template.name}</p>
                      <p className="text-xs text-muted-foreground">{template.description}</p>
                    </div>
                  </div>
                </div>
              ))}
              {!templates?.length && (
                <p className="col-span-full text-center text-muted-foreground py-4">
                  No templates found for this state. Upload templates to enable document generation.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}