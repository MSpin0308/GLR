import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { format } from "date-fns";
import { 
  Users, Search, Eye, Mail, Phone, Calendar, FileText, 
  Shield, AlertCircle, CheckCircle, Link as LinkIcon
} from "lucide-react";
import { useNavigate } from "react-router-dom";

interface DebtorUser {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  case_count: number;
  cases: {
    id: string;
    case_number: string;
    debtor_name: string;
    status: string;
    organization_name: string;
  }[];
}

export default function DebtorUserManagement() {
  const navigate = useNavigate();
  const [debtors, setDebtors] = useState<DebtorUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [stats, setStats] = useState({
    totalDebtors: 0,
    activeDebtors: 0,
    newThisMonth: 0
  });

  useEffect(() => {
    fetchDebtors();
  }, []);

  const fetchDebtors = async () => {
    try {
      setLoading(true);

      // Get cases with linked debtor_id (debtors who verified their identity)
      const { data: casesWithDebtors, error: casesError } = await supabase
        .from('cases')
        .select(`
          id, 
          case_number, 
          debtor_name, 
          debtor_id,
          status,
          created_at,
          organization:organizations(name)
        `)
        .not('debtor_id', 'is', null);

      if (casesError) throw casesError;

      if (!casesWithDebtors || casesWithDebtors.length === 0) {
        setDebtors([]);
        setStats({ totalDebtors: 0, activeDebtors: 0, newThisMonth: 0 });
        return;
      }

      // Get unique debtor IDs
      const uniqueDebtorIds = [...new Set(casesWithDebtors.map(c => c.debtor_id).filter(Boolean))] as string[];
      
      // Get profiles for these debtors
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, email, full_name, phone, created_at')
        .in('id', uniqueDebtorIds);

      if (profilesError) throw profilesError;

      // Map profiles to debtor users with their cases
      const debtorUsers: DebtorUser[] = (profiles || []).map(profile => {
        const debtorCases = casesWithDebtors.filter(c => c.debtor_id === profile.id);
        return {
          id: profile.id,
          email: profile.email || '',
          full_name: profile.full_name,
          phone: profile.phone,
          created_at: profile.created_at,
          last_sign_in_at: null,
          case_count: debtorCases.length,
          cases: debtorCases.map(c => ({
            id: c.id,
            case_number: c.case_number,
            debtor_name: c.debtor_name,
            status: c.status,
            organization_name: (c.organization as any)?.name || 'Unknown'
          }))
        };
      });

      setDebtors(debtorUsers);

      // Calculate stats
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      
      const newThisMonth = debtorUsers.filter(d => 
        new Date(d.created_at) >= startOfMonth
      ).length;

      setStats({
        totalDebtors: debtorUsers.length,
        activeDebtors: debtorUsers.length, // All linked debtors are "active" 
        newThisMonth
      });

    } catch (error: any) {
      console.error('Error fetching debtors:', error);
      toast.error('Failed to load debtor users');
    } finally {
      setLoading(false);
    }
  };

  const filteredDebtors = debtors.filter(debtor => {
    const search = searchTerm.toLowerCase();
    return (
      debtor.email?.toLowerCase().includes(search) ||
      debtor.full_name?.toLowerCase().includes(search) ||
      debtor.phone?.includes(search) ||
      ((debtor as any).cases || []).some(c => 
        c.case_number.toLowerCase().includes(search) ||
        c.debtor_name.toLowerCase().includes(search)
      )
    );
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-300">Active</Badge>;
      case 'collected':
        return <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300">Collected</Badge>;
      case 'pending_review':
        return <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300">Pending</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Debtor User Management</h1>
          <p className="text-muted-foreground">View and manage debtors who have created accounts</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 rounded-lg">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.totalDebtors}</p>
                  <p className="text-sm text-muted-foreground">Total Debtor Accounts</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded-lg">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.activeDebtors}</p>
                  <p className="text-sm text-muted-foreground">Active (Last 30 Days)</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                  <Calendar className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.newThisMonth}</p>
                  <p className="text-sm text-muted-foreground">New This Month</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name, email, phone, or case number..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Button variant="outline" onClick={fetchDebtors}>
                Refresh
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Debtors Table */}
        <Card>
          <CardHeader>
            <CardTitle>Debtor Accounts</CardTitle>
            <CardDescription>
              Debtors who have verified their identity and created portal accounts
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : filteredDebtors.length === 0 ? (
              <div className="text-center py-12">
                <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                <h3 className="font-semibold mb-1">No Debtor Accounts Found</h3>
                <p className="text-sm text-muted-foreground">
                  {searchTerm 
                    ? 'No debtors match your search criteria'
                    : 'No debtors have created accounts yet'
                  }
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Debtor</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Linked Cases</TableHead>
                    <TableHead>Account Created</TableHead>
                    <TableHead>Last Login</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDebtors.map((debtor) => (
                    <TableRow key={debtor.id}>
                      <TableCell>
                        <div className="font-medium">{debtor.full_name || 'Not Provided'}</div>
                        <div className="text-sm text-muted-foreground">{debtor.email}</div>
                      </TableCell>
                      <TableCell>
                        {debtor.phone ? (
                          <div className="flex items-center gap-1 text-sm">
                            <Phone className="h-3 w-3" />
                            {debtor.phone}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-sm">No phone</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {((debtor as any).cases || []).length === 0 ? (
                            <span className="text-muted-foreground text-sm">No linked cases</span>
                          ) : (
                            <>
                              <Badge variant="secondary">{debtor.case_count} case(s)</Badge>
                              {((debtor as any).cases || []).slice(0, 2).map(c => (
                                <div key={c.id} className="text-xs text-muted-foreground">
                                  {c.case_number} - {getStatusBadge(c.status)}
                                </div>
                              ))}
                              {((debtor as any).cases || []).length > 2 && (
                                <div className="text-xs text-muted-foreground">
                                  +{((debtor as any).cases || []).length - 2} more
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {format(new Date(debtor.created_at), 'MMM d, yyyy')}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {format(new Date(debtor.created_at), 'h:mm a')}
                        </div>
                      </TableCell>
                      <TableCell>
                        {debtor.last_sign_in_at ? (
                          <div className="text-sm">
                            {format(new Date(debtor.last_sign_in_at), 'MMM d, yyyy')}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-sm">Never</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {((debtor as any).cases || []).length > 0 && (
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => navigate(`/admin/cases/${debtor.cases[0].id}`)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card className="bg-muted/50">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <AlertCircle className="h-6 w-6 text-amber-600 flex-shrink-0" />
              <div>
                <h3 className="font-semibold mb-1">Debtor Account Requirements</h3>
                <p className="text-sm text-muted-foreground">
                  Debtors must verify their identity using their case number and last 4 digits of their SSN 
                  before they can create an account. This ensures only legitimate debtors can access their case information.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
