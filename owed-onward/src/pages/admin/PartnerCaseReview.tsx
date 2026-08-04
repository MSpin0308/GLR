import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { 
  FileText, RefreshCw, Search, Building2, Eye, Award, DollarSign, Calendar
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

interface PartnerCase {
  id: string;
  case_number: string;
  debtor_name: string;
  original_judgment_amount: number;
  judgment_date: string;
  judgment_state: string;
  submitted_at: string;
  status: string;
  organization: {
    id: string;
    name: string;
    partner_type: string;
    is_partner: boolean;
  };
}

export default function PartnerCaseReview() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [cases, setCases] = useState<PartnerCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchPartnerCases();
  }, []);

  const fetchPartnerCases = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("cases")
        .select(`
          id,
          case_number,
          debtor_name,
          original_judgment_amount,
          judgment_date,
          judgment_state,
          submitted_at,
          status,
          organizations!cases_organization_id_fkey(
            id,
            name,
            partner_type,
            is_partner
          )
        `)
        .eq("status", "pending_review")
        .order("submitted_at", { ascending: false });

      if (error) throw error;

      // Filter to only partner organization cases
      const partnerCases = (data || [])
        .filter((c: any) => c.organizations?.is_partner === true)
        .map((c: any) => ({
          ...c,
          organization: c.organizations
        }));

      setCases(partnerCases);
    } catch (error) {
      console.error("Error fetching partner cases:", error);
      toast({ title: "Error", description: "Failed to load partner cases", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const getPartnerTypeBadge = (type: string) => {
    switch (type) {
      case 'referral':
        return <Badge className="bg-purple-600 text-white">Referral</Badge>;
      case 'client':
        return <Badge className="bg-blue-600 text-white">Client</Badge>;
      case 'both':
        return <Badge className="bg-green-600 text-white">Full Partner</Badge>;
      default:
        return <Badge variant="secondary">{type}</Badge>;
    }
  };

  const filteredCases = cases.filter(c => 
    !searchQuery ||
    c.case_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.debtor_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.organization?.name || "Unknown".toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Partner Case Submission Review</h1>
            <p className="text-muted-foreground">Review cases submitted by partner organizations</p>
          </div>
          <Button variant="outline" onClick={fetchPartnerCases} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        {/* Summary */}
        <Card className="bg-gradient-to-r from-primary/10 to-accent/10">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <Award className="h-8 w-8 text-primary" />
              <div>
                <p className="text-2xl font-bold">{cases.length}</p>
                <p className="text-sm text-muted-foreground">Partner Cases Pending Review</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Search */}
        <Card>
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by case number, debtor, or partner name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Cases Table */}
        <Card>
          <CardHeader>
            <CardTitle>Partner Cases ({filteredCases.length})</CardTitle>
            <CardDescription>Cases from partner organizations pending review</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : filteredCases.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No partner cases pending review</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Case #</TableHead>
                    <TableHead>Partner</TableHead>
                    <TableHead>Debtor</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>State</TableHead>
                    <TableHead>Judgment Date</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCases.map((caseItem) => (
                    <TableRow key={caseItem.id}>
                      <TableCell className="font-mono text-sm">{caseItem.case_number}</TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{caseItem.organization?.name || "Unknown"}</span>
                          </div>
                          <div>{getPartnerTypeBadge(caseItem.organization?.partner_type)}</div>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">{caseItem.debtor_name}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <DollarSign className="h-4 w-4 text-muted-foreground" />
                          <span className="font-semibold">
                            {caseItem.original_judgment_amount.toLocaleString()}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{caseItem.judgment_state}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-sm">
                          <Calendar className="h-3 w-3 text-muted-foreground" />
                          {format(new Date(caseItem.judgment_date), 'MMM d, yyyy')}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDistanceToNow(new Date(caseItem.submitted_at), { addSuffix: true })}
                      </TableCell>
                      <TableCell>
                        <Button 
                          size="sm"
                          onClick={() => navigate(`/admin/intake/${caseItem.organization.id}/${caseItem.id}`)}
                        >
                          <Eye className="h-3 w-3 mr-1" /> Review
                        </Button>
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
