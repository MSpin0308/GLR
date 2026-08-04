import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TrendingUp, Users, DollarSign, Award } from "lucide-react";

export default function PartnerAnalytics() {
  const [industryStats, setIndustryStats] = useState<any[]>([]);
  const [topReferrers, setTopReferrers] = useState<any[]>([]);
  const [sourceStats, setSourceStats] = useState({ dashboard: 0, website: 0 });

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    // Get industry breakdown
    const { data: orgs } = await supabase
      .from('organizations')
      .select(`
        industry_type,
        is_partner,
        cases(count),
        partner_referrals!partner_organization_id(commission_earned)
      `)
      .eq('is_partner', true);

    if (orgs) {
      const grouped = orgs.reduce((acc: any, org: any) => {
        const industry = org.industry_type || 'other';
        if (!acc[industry]) {
          acc[industry] = {
            industry: industry,
            partners: 0,
            cases: 0,
            referrals: 0,
            commissions: 0,
          };
        }
        acc[industry].partners += 1;
        acc[industry].cases += org.cases?.[0]?.count || 0;
        acc[industry].referrals += org.partner_referrals?.length || 0;
        acc[industry].commissions += org.partner_referrals?.reduce((sum: number, r: any) => 
          sum + Number(r.commission_earned || 0), 0) || 0;
        return acc;
      }, {});

      setIndustryStats(Object.values(grouped));
    }

    // Get top referrers
    const { data: referrers } = await supabase
      .from('partner_referrals')
      .select(`
        partner_organization_id,
        commission_earned,
        organizations!partner_organization_id(name, referral_code)
      `)
      .order('commission_earned', { ascending: false })
      .limit(10);

    if (referrers) {
      const aggregated = referrers.reduce((acc: any[], ref: any) => {
        const existing = acc.find(r => r.org_id === ref.partner_organization_id);
        if (existing) {
          existing.total_earned += Number(ref.commission_earned || 0);
          existing.referral_count += 1;
        } else {
          acc.push({
            org_id: ref.partner_organization_id,
            org_name: ref.organizations?.name,
            referral_code: ref.organizations?.referral_code,
            total_earned: Number(ref.commission_earned || 0),
            referral_count: 1,
          });
        }
        return acc;
      }, []);

      setTopReferrers(aggregated.sort((a, b) => b.total_earned - a.total_earned).slice(0, 10));
    }

    // Get application source stats
    const { data: apps } = await supabase
      .from('bulk_case_submissions')
      .select('notes')
      .ilike('notes', '%master agreement%');

    if (apps) {
      const stats = apps.reduce((acc: any, app: any) => {
        if (app.notes?.includes('Source: dashboard')) {
          acc.dashboard += 1;
        } else if (app.notes?.includes('Source: website')) {
          acc.website += 1;
        }
        return acc;
      }, { dashboard: 0, website: 0 });
      setSourceStats(stats);
    }
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Partner Analytics</h1>
        <p className="text-muted-foreground">Performance metrics across industries and partners</p>
      </div>

      <div className="space-y-6">
        {/* Application Sources */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span>📊</span> Dashboard Applications
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{sourceStats.dashboard}</div>
              <p className="text-sm text-muted-foreground">From creditor dashboard</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span>🌐</span> Website Applications
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{sourceStats.website}</div>
              <p className="text-sm text-muted-foreground">From public website</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Industry Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Industry</TableHead>
                  <TableHead>Partners</TableHead>
                  <TableHead>Cases</TableHead>
                  <TableHead>Referrals</TableHead>
                  <TableHead>Commissions Paid</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {industryStats.map((stat) => (
                  <TableRow key={stat.industry}>
                    <TableCell>
                      <Badge variant="outline">{stat.industry}</Badge>
                    </TableCell>
                    <TableCell>{stat.partners}</TableCell>
                    <TableCell>{stat.cases}</TableCell>
                    <TableCell>{stat.referrals}</TableCell>
                    <TableCell>${stat.commissions.toFixed(2)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Referring Partners</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Organization</TableHead>
                  <TableHead>Referral Code</TableHead>
                  <TableHead>Referrals</TableHead>
                  <TableHead>Total Earned</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topReferrers.map((referrer) => (
                  <TableRow key={referrer.org_id}>
                    <TableCell className="font-medium">{referrer.org_name}</TableCell>
                    <TableCell>
                      <code className="text-xs bg-muted px-2 py-1 rounded">
                        {referrer.referral_code}
                      </code>
                    </TableCell>
                    <TableCell>{referrer.referral_count}</TableCell>
                    <TableCell>${referrer.total_earned.toFixed(2)}</TableCell>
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
