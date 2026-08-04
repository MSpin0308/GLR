import { useState } from "react";
import { useNavigate } from "react-router-dom";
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
import { 
  ArrowLeft, 
  Plus, 
  FileText, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  User,
  MapPin
} from "lucide-react";
import { toast } from "sonner";
import { format, differenceInDays } from "date-fns";


const resultConfig: Record<string, { label: string; color: string; icon: any }> = {
  pending: { label: "Pending", color: "bg-gray-100 text-gray-800", icon: Clock },
  successful: { label: "Successful", color: "bg-green-100 text-green-800", icon: CheckCircle2 },
  failed_not_home: { label: "Not Home", color: "bg-yellow-100 text-yellow-800", icon: AlertTriangle },
  failed_wrong_address: { label: "Wrong Address", color: "bg-orange-100 text-orange-800", icon: MapPin },
  failed_refused: { label: "Refused", color: "bg-red-100 text-red-800", icon: XCircle },
  failed_other: { label: "Other Failure", color: "bg-red-100 text-red-800", icon: XCircle }
};

export default function ServiceStatusDashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [recordDialogOpen, setRecordDialogOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<string | null>(null);
  const [newAttempt, setNewAttempt] = useState({
    document_id: "",
    case_id: "",
    process_server_id: "",
    attempt_date: new Date().toISOString().split('T')[0],
    attempt_time: "",
    service_address: "",
    result: "pending",
    person_served: "",
    relationship_to_defendant: "",
    notes: ""
  });

  // Fetch all pending service documents
  const { data: pendingDocuments, isLoading: docsLoading } = useQuery({
    queryKey: ["pending-service-documents"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("documents")
        .select(`
          *,
          cases (
            id,
            case_number,
            debtor_name,
            debtor_address_line1,
            debtor_city,
            debtor_state,
            debtor_zip_code
          ),
          process_server:rolodex_organizations (
            id,
            legal_name,
            display_name
          )
        `)
        .in("document_type", ["garnishment_packet", "levy_packet", "legal"])
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data;
    }
  });

  // Fetch service attempts
  const { data: attempts, isLoading: attemptsLoading } = useQuery({
    queryKey: ["service-attempts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_attempts")
        .select(`
          *,
          documents (
            id,
            file_name,
            document_type
          ),
          cases (
            case_number,
            debtor_name
          ),
          process_server:rolodex_organizations (
            legal_name,
            display_name
          )
        `)
        .order("attempt_date", { ascending: false })
        .limit(100);
      
      if (error) throw error;
      return data;
    }
  });

  // Record attempt mutation
  const recordAttemptMutation = useMutation({
    mutationFn: async (attempt: typeof newAttempt) => {
      const { data: userData } = await supabase.auth.getUser();
      
      // Get current attempt count
      const { count } = await supabase
        .from("service_attempts")
        .select("*", { count: "exact", head: true })
        .eq("document_id", attempt.document_id);
      
      const { data, error } = await supabase
        .from("service_attempts")
        .insert({
          ...attempt,
          attempt_number: (count || 0) + 1,
          created_by: userData.user?.id,
          process_server_id: attempt.process_server_id || null
        })
        .select()
        .single();
      
      if (error) throw error;
      
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["service-attempts"] });
      queryClient.invalidateQueries({ queryKey: ["pending-service-documents"] });
      setRecordDialogOpen(false);
      setNewAttempt({
        document_id: "",
        case_id: "",
        process_server_id: "",
        attempt_date: new Date().toISOString().split('T')[0],
        attempt_time: "",
        service_address: "",
        result: "pending",
        person_served: "",
        relationship_to_defendant: "",
        notes: ""
      });
      toast.success("Service attempt recorded");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to record attempt");
    }
  });

  const openRecordDialog = (doc: any) => {
    setSelectedDocument(doc.id);
    const caseData = doc.cases;
    const address = caseData ? 
      `${caseData.debtor_address_line1 || ""}, ${caseData.debtor_city || ""}, ${caseData.debtor_state || ""} ${caseData.debtor_zip_code || ""}` : 
      "";
    
    setNewAttempt(prev => ({
      ...prev,
      document_id: doc.id,
      case_id: caseData?.id || "",
      service_address: address.trim(),
      process_server_id: doc.process_server?.id || ""
    }));
    setRecordDialogOpen(true);
  };

  // Calculate stats
  const stats = {
    pending: pendingDocuments?.length || 0,
    successful: attempts?.filter(a => a.result === "successful").length || 0,
    failed: attempts?.filter(a => a.result.startsWith("failed")).length || 0,
    totalAttempts: attempts?.length || 0
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Service Status Dashboard</h1>
            <p className="text-muted-foreground">
              Track and manage process service for all cases
            </p>
          </div>
          <Button variant="outline" onClick={() => navigate("/admin")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Pending Service</p>
                  <p className="text-3xl font-bold">{stats.pending}</p>
                </div>
                <Clock className="h-8 w-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Successfully Served</p>
                  <p className="text-3xl font-bold">{stats.successful}</p>
                </div>
                <CheckCircle2 className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Failed Attempts</p>
                  <p className="text-3xl font-bold">{stats.failed}</p>
                </div>
                <XCircle className="h-8 w-8 text-red-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Attempts</p>
                  <p className="text-3xl font-bold">{stats.totalAttempts}</p>
                </div>
                <FileText className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="pending">
          <TabsList>
            <TabsTrigger value="pending">
              Pending Service
              {stats.pending > 0 && (
                <Badge variant="secondary" className="ml-2">{stats.pending}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="history">Attempt History</TabsTrigger>
          </TabsList>

          {/* Pending Service Tab */}
          <TabsContent value="pending" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Documents Awaiting Service</CardTitle>
                <CardDescription>
                  Documents that need to be served on debtors or third parties
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Document</TableHead>
                      <TableHead>Case</TableHead>
                      <TableHead>Debtor</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Process Server</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {docsLoading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          Loading...
                        </TableCell>
                      </TableRow>
                    ) : pendingDocuments && pendingDocuments.length > 0 ? (
                      pendingDocuments.map((doc) => {
                        const daysPending = differenceInDays(new Date(), new Date(doc.created_at));
                        const caseData = doc.cases as any;
                        
                        return (
                          <TableRow key={doc.id}>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <FileText className="h-4 w-4 text-muted-foreground" />
                                <div>
                                  <p className="font-medium">{doc.file_name}</p>
                                  <p className="text-xs text-muted-foreground capitalize">
                                    {doc.document_type?.replace(/_/g, " ")}
                                  </p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Button 
                                variant="link" 
                                className="p-0 h-auto"
                                onClick={() => navigate(`/admin/case/${caseData?.id}`)}
                              >
                                {caseData?.case_number}
                              </Button>
                            </TableCell>
                            <TableCell>
                              <div>
                                <p className="font-medium">{caseData?.debtor_name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {caseData?.debtor_city}, {caseData?.debtor_state}
                                </p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div>
                                <p>{format(new Date(doc.created_at), "MMM d, yyyy")}</p>
                                <p className={`text-xs ${daysPending > 30 ? "text-red-500" : "text-muted-foreground"}`}>
                                  {daysPending} days ago
                                </p>
                              </div>
                            </TableCell>
                            <TableCell>
                              {doc.process_server ? (
                                <Badge variant="outline">
                                  <User className="h-3 w-3 mr-1" />
                                  {(doc.process_server as any)?.display_name || (doc.process_server as any)?.legal_name}
                                </Badge>
                              ) : (
                                <Badge variant="secondary">Unassigned</Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <Button 
                                size="sm"
                                onClick={() => openRecordDialog(doc)}
                              >
                                <Plus className="h-3 w-3 mr-1" />
                                Record Attempt
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                          No documents pending service
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Service Attempt History</CardTitle>
                <CardDescription>
                  Record of all service attempts
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Document</TableHead>
                      <TableHead>Case</TableHead>
                      <TableHead>Process Server</TableHead>
                      <TableHead>Result</TableHead>
                      <TableHead>Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {attemptsLoading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          Loading...
                        </TableCell>
                      </TableRow>
                    ) : attempts && attempts.length > 0 ? (
                      attempts.map((attempt) => {
                        const resultInfo = resultConfig[attempt.result] || resultConfig.pending;
                        const Icon = resultInfo.icon;
                        
                        return (
                          <TableRow key={attempt.id}>
                            <TableCell>
                              <div>
                                <p>{format(new Date(attempt.attempt_date), "MMM d, yyyy")}</p>
                                {attempt.attempt_time && (
                                  <p className="text-xs text-muted-foreground">
                                    {attempt.attempt_time}
                                  </p>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <p className="font-medium">{(attempt.documents as any)?.file_name}</p>
                            </TableCell>
                            <TableCell>
                              <div>
                                <p className="font-medium">{(attempt.cases as any)?.case_number}</p>
                                <p className="text-xs text-muted-foreground">
                                  {(attempt.cases as any)?.debtor_name}
                                </p>
                              </div>
                            </TableCell>
                            <TableCell>
                              {attempt.process_server ? (
                                (attempt.process_server as any)?.display_name || (attempt.process_server as any)?.legal_name
                              ) : "-"}
                            </TableCell>
                            <TableCell>
                              <Badge className={resultInfo.color}>
                                <Icon className="h-3 w-3 mr-1" />
                                {resultInfo.label}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {attempt.result === "successful" && attempt.person_served && (
                                <p className="text-sm">
                                  Served to: {attempt.person_served}
                                  {attempt.relationship_to_defendant && ` (${attempt.relationship_to_defendant})`}
                                </p>
                              )}
                              {attempt.notes && (
                                <p className="text-xs text-muted-foreground">{attempt.notes}</p>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                          No service attempts recorded
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Record Attempt Dialog */}
        <Dialog open={recordDialogOpen} onOpenChange={setRecordDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Record Service Attempt</DialogTitle>
              <DialogDescription>
                Log the result of a service attempt
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Attempt Date</Label>
                  <Input
                    type="date"
                    value={newAttempt.attempt_date}
                    onChange={(e) => setNewAttempt(prev => ({ ...prev, attempt_date: e.target.value }))}
                  />
                </div>
                <div>
                  <Label>Attempt Time</Label>
                  <Input
                    type="time"
                    value={newAttempt.attempt_time}
                    onChange={(e) => setNewAttempt(prev => ({ ...prev, attempt_time: e.target.value }))}
                  />
                </div>
              </div>
              
              <div>
                <Label>Service Address</Label>
                <Input
                  value={newAttempt.service_address}
                  onChange={(e) => setNewAttempt(prev => ({ ...prev, service_address: e.target.value }))}
                  placeholder="Address where service was attempted"
                />
              </div>
              
              <div>
                <Label>Process Server</Label>
                <Input
                  value={newAttempt.process_server_id}
                  onChange={(e) => setNewAttempt(prev => ({ ...prev, process_server_id: e.target.value }))}
                  placeholder="Enter process server ID or name"
                />
              </div>
              
              <div>
                <Label>Result</Label>
                <Select
                  value={newAttempt.result}
                  onValueChange={(v) => setNewAttempt(prev => ({ ...prev, result: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="successful">Successful</SelectItem>
                    <SelectItem value="failed_not_home">Failed - Not Home</SelectItem>
                    <SelectItem value="failed_wrong_address">Failed - Wrong Address</SelectItem>
                    <SelectItem value="failed_refused">Failed - Refused</SelectItem>
                    <SelectItem value="failed_other">Failed - Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {newAttempt.result === "successful" && (
                <>
                  <div>
                    <Label>Person Served</Label>
                    <Input
                      value={newAttempt.person_served}
                      onChange={(e) => setNewAttempt(prev => ({ ...prev, person_served: e.target.value }))}
                      placeholder="Name of person who accepted service"
                    />
                  </div>
                  <div>
                    <Label>Relationship to Defendant (if substitute service)</Label>
                    <Input
                      value={newAttempt.relationship_to_defendant}
                      onChange={(e) => setNewAttempt(prev => ({ ...prev, relationship_to_defendant: e.target.value }))}
                      placeholder="e.g., Spouse, Cohabitant, Agent"
                    />
                  </div>
                </>
              )}
              
              <div>
                <Label>Notes</Label>
                <Textarea
                  value={newAttempt.notes}
                  onChange={(e) => setNewAttempt(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Additional details about the attempt..."
                />
              </div>
            </div>
            
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRecordDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={() => recordAttemptMutation.mutate(newAttempt)}
                disabled={!newAttempt.attempt_date || recordAttemptMutation.isPending}
              >
                {recordAttemptMutation.isPending ? "Recording..." : "Record Attempt"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}