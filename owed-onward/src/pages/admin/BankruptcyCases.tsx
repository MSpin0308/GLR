import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle, Search, ExternalLink, FileText, Ban, Play } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface BankruptcyCase {
  id: string;
  case_number: string;
  debtor_name: string;
  original_judgment_amount: number;
  status: string;
  has_bankruptcy_filing: boolean;
  bankruptcy_detected_at: string | null;
  bankruptcy_case_number: string | null;
  bankruptcy_chapter: string | null;
  organization: {
    name: string;
  };
}

export default function BankruptcyCases() {
  const navigate = useNavigate();
  const [cases, setCases] = useState<BankruptcyCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  useEffect(() => {
    fetchBankruptcyCases();
  }, []);

  const fetchBankruptcyCases = async () => {
    try {
      const { data, error } = await supabase
        .from("cases")
        .select(`
          id,
          case_number,
          debtor_name,
          original_judgment_amount,
          status,
          has_bankruptcy_filing,
          bankruptcy_detected_at,
          bankruptcy_case_number,
          bankruptcy_chapter,
          organizations!cases_organization_id_fkey(name)
        `)
        .eq("has_bankruptcy_filing", true)
        .order("bankruptcy_detected_at", { ascending: false, nullsFirst: false });

      if (error) throw error;

      const formattedCases = (data || []).map((c: any) => ({
        ...c,
        organization: c.organizations
      }));

      setCases(formattedCases);
    } catch (error) {
      console.error("Error fetching bankruptcy cases:", error);
      toast.error("Failed to load bankruptcy cases");
    } finally {
      setLoading(false);
    }
  };

  const handlePauseCase = async (caseId: string) => {
    try {
      const { error } = await supabase
        .from("cases")
        .update({ 
          status: "dormant",
          bankruptcy_detected_at: new Date().toISOString()
        })
        .eq("id", caseId);

      if (error) throw error;
      
      toast.success("Case paused due to bankruptcy");
      fetchBankruptcyCases();
    } catch (error) {
      console.error("Error pausing case:", error);
      toast.error("Failed to pause case");
    }
  };

  const handleResumeCase = async (caseId: string) => {
    try {
      const { error } = await supabase
        .from("cases")
        .update({ status: "active" })
        .eq("id", caseId);

      if (error) throw error;
      
      toast.success("Case resumed");
      fetchBankruptcyCases();
    } catch (error) {
      console.error("Error resuming case:", error);
      toast.error("Failed to resume case");
    }
  };

  const filteredCases = cases.filter(c => {
    const matchesSearch = c.debtor_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.case_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.organization?.name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const statusBadge = (status: string) => {
    const config: Record<string, { label: string; className: string }> = {
      active: { label: "Active", className: "bg-green-100 text-green-800" },
      dormant: { label: "Paused", className: "bg-orange-100 text-orange-800" },
      pending_review: { label: "Pending", className: "bg-yellow-100 text-yellow-800" },
      closed: { label: "Closed", className: "bg-gray-100 text-gray-800" },
    };
    const c = config[status] || { label: status, className: "bg-gray-100 text-gray-800" };
    return <Badge className={c.className}>{c.label}</Badge>;
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <AlertTriangle className="h-8 w-8 text-red-500" />
              Bankruptcy Cases
            </h1>
            <p className="text-muted-foreground">
              Cases flagged with bankruptcy filings requiring special handling
            </p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-red-600">{cases.length}</div>
              <p className="text-sm text-muted-foreground">Total Bankruptcy Cases</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-orange-600">
                {cases.filter(c => c.status === "dormant").length}
              </div>
              <p className="text-sm text-muted-foreground">Paused Cases</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-green-600">
                {cases.filter(c => c.status === "active").length}
              </div>
              <p className="text-sm text-muted-foreground">Still Active</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">
                ${cases.reduce((sum, c) => sum + c.original_judgment_amount, 0).toLocaleString()}
              </div>
              <p className="text-sm text-muted-foreground">Total at Risk</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Filter Cases</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by debtor name, case number, or client..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="dormant">Paused</SelectItem>
                  <SelectItem value="pending_review">Pending Review</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Cases Table */}
        <Card>
          <CardHeader>
            <CardTitle>Bankruptcy Cases ({filteredCases.length})</CardTitle>
            <CardDescription>
              Cases where the debtor has filed for bankruptcy protection
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-muted-foreground text-center py-8">Loading...</p>
            ) : filteredCases.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                No bankruptcy cases found
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Case #</TableHead>
                    <TableHead>Debtor</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Bankruptcy Info</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCases.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">{c.case_number}</TableCell>
                      <TableCell>{c.debtor_name}</TableCell>
                      <TableCell>{c.organization?.name || "—"}</TableCell>
                      <TableCell>${c.original_judgment_amount.toLocaleString()}</TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {c.bankruptcy_chapter && (
                            <span className="font-medium">Chapter {c.bankruptcy_chapter}</span>
                          )}
                          {c.bankruptcy_case_number && (
                            <div className="text-muted-foreground">#{c.bankruptcy_case_number}</div>
                          )}
                          {c.bankruptcy_detected_at && (
                            <div className="text-xs text-muted-foreground">
                              Detected: {format(new Date(c.bankruptcy_detected_at), "MM/dd/yyyy")}
                            </div>
                          )}
                          {!c.bankruptcy_chapter && !c.bankruptcy_case_number && (
                            <span className="text-muted-foreground">Details pending</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{statusBadge(c.status)}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/admin/case/${c.id}`)}
                          >
                            <FileText className="h-4 w-4 mr-1" />
                            View
                          </Button>
                          {c.status === "active" ? (
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handlePauseCase(c.id)}
                            >
                              <Ban className="h-4 w-4 mr-1" />
                              Pause
                            </Button>
                          ) : c.status === "dormant" ? (
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => handleResumeCase(c.id)}
                            >
                              <Play className="h-4 w-4 mr-1" />
                              Resume
                            </Button>
                          ) : null}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => window.open("https://www.pacer.uscourts.gov/", "_blank")}
                          >
                            <ExternalLink className="h-4 w-4" />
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
      </div>
    </DashboardLayout>
  );
}
