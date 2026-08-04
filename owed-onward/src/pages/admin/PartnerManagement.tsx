import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Users, TrendingUp, DollarSign, Award } from "lucide-react";
import { toast } from "sonner";

export default function PartnerManagement() {
  const [partners, setPartners] = useState<any[]>([]);
  const [filteredPartners, setFilteredPartners] = useState<any[]>([]);
  const [industryFilter, setIndustryFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [stats, setStats] = useState({
    totalPartners: 0,
    activePartners: 0,
    totalReferrals: 0,
    totalCommissions: 0,
  });

  const fetchPartners = async () => {
    const { data: orgs } = await supabase
      .from("organizations")
      .select(`
        *,
        partner_referrals:partner_referrals(count),
        cases:cases(count)
      `)
      .eq("is_partner", true)
      .order("created_at", { ascending: false });

    if (orgs) {
      setPartners(orgs);
      setFilteredPartners(orgs);
      
      // Calculate stats
      const { data: referrals } = await supabase
        .from("partner_referrals")
        .select("commission_earned");
      
      const totalCommissions = referrals?.reduce((sum, r) => sum + Number(r.commission_earned || 0), 0) || 0;
      
      setStats({
        totalPartners: orgs.length,
        activePartners: orgs.filter(o => o.partner_activated_at).length,
        totalReferrals: referrals?.length || 0,
        totalCommissions,
      });
    }
  };

  useEffect(() => {
    fetchPartners();
  }, []);

  useEffect(() => {
    let filtered = partners;
    
    if (industryFilter !== "all") {
      filtered = filtered.filter(p => p.industry_type === industryFilter);
    }
    
    if (searchQuery) {
      filtered = filtered.filter(p => 
        p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.contact_email?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    setFilteredPartners(filtered);
  }, [industryFilter, searchQuery, partners]);

  const getIndustryLabel = (type: string) => {
    const labels: Record<string, string> = {
      law_firm: "Law Firm",
      landlord: "Landlord",
      property_management: "Property Management",
      medical: "Medical",
      contractor: "Contractor",
      small_business: "Small Business",
      lender: "Lender",
      government: "Government",
      judgment_investor: "Judgment Investor",
      other: "Other",
    };
    return labels[type] || type;
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Partner Management</h1>
        <p className="text-muted-foreground">Manage partner organizations and referral programs</p>
      </div>
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Partners</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalPartners}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Partners</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.activePartners}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Referrals</CardTitle>
              <Award className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalReferrals}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Commissions</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${stats.totalCommissions.toFixed(2)}</div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Partner Directory</CardTitle>
              <div className="flex gap-2">
                <Input
                  placeholder="Search partners..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-64"
                />
                <Select value={industryFilter} onValueChange={setIndustryFilter}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Filter by industry" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Industries</SelectItem>
                    <SelectItem value="law_firm">Law Firms</SelectItem>
                    <SelectItem value="landlord">Landlords</SelectItem>
                    <SelectItem value="medical">Medical</SelectItem>
                    <SelectItem value="contractor">Contractors</SelectItem>
                    <SelectItem value="lender">Lenders</SelectItem>
                    <SelectItem value="small_business">Small Business</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Organization</TableHead>
                  <TableHead>Industry</TableHead>
                  <TableHead>Referral Code</TableHead>
                  <TableHead>Commission Rate</TableHead>
                  <TableHead>Cases</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPartners.map((partner) => (
                  <TableRow key={partner.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{partner.name}</p>
                        <p className="text-sm text-muted-foreground">{partner.contact_email}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {getIndustryLabel(partner.industry_type || 'other')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <code className="text-xs bg-muted px-2 py-1 rounded">
                        {partner.referral_code || 'N/A'}
                      </code>
                    </TableCell>
                    <TableCell>
                      {partner.commission_override 
                        ? `${partner.commission_override}% (Override)` 
                        : `${partner.referral_commission_rate || 0}%`}
                    </TableCell>
                    <TableCell>{partner.cases?.[0]?.count || 0}</TableCell>
                    <TableCell>
                      <Badge variant={partner.partner_activated_at ? "default" : "secondary"}>
                        {partner.partner_activated_at ? "Active" : "Pending"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => window.location.href = `/admin/client-management?org=${partner.id}`}
                      >
                        View Details
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
