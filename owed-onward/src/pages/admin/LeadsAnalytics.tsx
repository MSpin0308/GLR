import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { supabase } from "@/integrations/supabase/client";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import { Users, CheckCircle, DollarSign, TrendingUp, CalendarIcon } from "lucide-react";
import { format } from "date-fns";

interface KPIData {
  total_leads: number;
  qualified_leads: number;
  collected_leads: number;
  conversion_rate: number;
  total_collected: number;
  median_days: number | null;
}

interface LeadsByPage {
  page_path: string;
  leads: number;
  sessions: number;
}

interface LeadsByCTA {
  cta_id: string;
  page_path: string;
  leads: number;
}

interface SourceData {
  source: string;
  medium: string;
  leads: number;
}

interface RevenueData {
  source?: string;
  medium?: string;
  page_path?: string;
  client_type?: string;
  total_revenue: number;
  lead_count: number;
  revenue_per_lead: number;
}

interface CohortData {
  client_type?: string;
  source?: string;
  medium?: string;
  cta_clicks: number;
  form_views: number;
  form_submits: number;
  qualified: number;
  collected: number;
  total_collected: number;
  cta_to_view_rate: number;
  view_to_submit_rate: number;
  submit_to_qualified_rate: number;
}

interface CTAPerformance {
  cta_id: string;
  page_path: string;
  client_type: string;
  clicks: number;
  form_views: number;
  form_submits: number;
  qualified: number;
  collected: number;
  total_revenue: number;
  click_to_view_rate: number;
  click_to_submit_rate: number;
  click_to_qualified_rate: number;
  revenue_per_click: number;
}

interface AlertHistory {
  id: string;
  alert_message: string;
  metric_value: number;
  threshold_value: number;
  triggered_at: string;
  resolved_at: string | null;
}

interface FunnelData {
  cta_clicks: number;
  form_views: number;
  form_submits: number;
  qualified: number;
  collected: number;
  cta_to_view_rate: number;
  view_to_submit_rate: number;
  submit_to_qualified_rate: number;
  qualified_to_collected_rate: number;
  overall_conversion_rate: number;
}

interface Lead {
  id: string;
  created_at: string;
  full_name: string;
  email: string;
  state: string;
  status: string;
  ft_source?: string;
  lead_score?: number;
  judgment_amount?: string;
  client_type?: string;
}

interface Collection {
  amount_collected: number;
}

export default function LeadsAnalytics() {
  const [kpis, setKPIs] = useState<KPIData | null>(null);
  const [leadsByPage, setLeadsByPage] = useState<LeadsByPage[]>([]);
  const [leadsByCTA, setLeadsByCTA] = useState<LeadsByCTA[]>([]);
  const [firstTouchSources, setFirstTouchSources] = useState<SourceData[]>([]);
  const [lastTouchSources, setLastTouchSources] = useState<SourceData[]>([]);
  const [revenueByFirstTouch, setRevenueByFirstTouch] = useState<RevenueData[]>([]);
  const [revenueByPage, setRevenueByPage] = useState<RevenueData[]>([]);
  const [funnel, setFunnel] = useState<FunnelData | null>(null);
  const [recentLeads, setRecentLeads] = useState<Lead[]>([]);
  const [cohortByClientType, setCohortByClientType] = useState<CohortData[]>([]);
  const [cohortBySource, setCohortBySource] = useState<CohortData[]>([]);
  const [ctaPerformance, setCTAPerformance] = useState<CTAPerformance[]>([]);
  const [alertHistory, setAlertHistory] = useState<AlertHistory[]>([]);
  
  // Filter states
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [selectedClientType, setSelectedClientType] = useState<string>("all");
  const [minLeadScore, setMinLeadScore] = useState<number>(0);

  useEffect(() => {
    fetchAnalytics();
  }, [startDate, endDate, selectedClientType, minLeadScore]);

  const fetchAnalytics = async () => {
    try {
      // Build query with filters
      let leadsQuery = (supabase as any).from('leads').select('*');
      
      if (startDate) {
        leadsQuery = leadsQuery.gte('created_at', startDate.toISOString());
      }
      if (endDate) {
        leadsQuery = leadsQuery.lte('created_at', endDate.toISOString());
      }
      if (selectedClientType !== 'all') {
        leadsQuery = leadsQuery.eq('client_type', selectedClientType);
      }
      if (minLeadScore > 0) {
        leadsQuery = leadsQuery.gte('lead_score', minLeadScore);
      }
      
      // Fetch leads and collections
      const { data: leads, error: leadsError } = await leadsQuery;
      
      const { data: collections, error: collectionsError } = await (supabase as any)
        .from('collections')
        .select('*');
      
      if (leadsError) console.error('Leads error:', leadsError);
      if (collectionsError) console.error('Collections error:', collectionsError);
      
      if (leads) {
        const totalLeads = leads.length;
        const qualifiedLeads = leads.filter(l => 
          ['qualified', 'converted'].includes(l.status || '')
        ).length;
        const totalCollected = collections?.reduce((sum, c) => sum + Number(c.amount_collected || 0), 0) || 0;
        const avgScore = leads.length > 0 
          ? leads.reduce((sum, l) => sum + (l.lead_score || 0), 0) / leads.length 
          : 0;
        
        setKPIs({
          total_leads: totalLeads,
          qualified_leads: qualifiedLeads,
          collected_leads: collections?.length || 0,
          conversion_rate: totalLeads > 0 ? ((collections?.length || 0) / totalLeads) * 100 : 0,
          total_collected: totalCollected,
          median_days: avgScore,
        });
      }

      // Fetch recent leads with score filter
      let recentQuery = (supabase as any)
        .from('leads')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);
      
      if (minLeadScore > 0) {
        recentQuery = recentQuery.gte('lead_score', minLeadScore);
      }
      
      const { data: recent } = await recentQuery;
      if (recent) setRecentLeads(recent);

      // Fetch leads by page view
      const { data: pageData } = await (supabase as any)
        .from('v_leads_by_page')
        .select('*');
      
      if (pageData) {
        setLeadsByPage(pageData.map((p: any) => ({
          page_path: p.page,
          leads: p.lead_count,
          sessions: p.lead_count
        })));
      }

      // Fetch leads by CTA view
      const { data: ctaData } = await (supabase as any)
        .from('v_leads_by_cta')
        .select('*');
      
      if (ctaData) {
        setLeadsByCTA(ctaData.map((c: any) => ({
          cta_id: c.cta,
          page_path: '',
          leads: c.lead_count
        })));
      }

      // Fetch first-touch sources
      const { data: ftSources } = await (supabase as any)
        .from('v_sources_first_touch')
        .select('*');
      
      if (ftSources) {
        setFirstTouchSources(ftSources.map((s: any) => ({
          source: s.source,
          medium: s.medium,
          leads: s.lead_count
        })));
      }

      // Fetch last-touch sources
      const { data: ltSources } = await (supabase as any)
        .from('v_sources_last_touch')
        .select('*');
      
      if (ltSources) {
        setLastTouchSources(ltSources.map((s: any) => ({
          source: s.source,
          medium: s.medium,
          leads: s.lead_count
        })));
      }

      // Fetch revenue by first touch
      const { data: revenueByFT } = await (supabase as any)
        .from('v_revenue_by_first_touch')
        .select('*')
        .order('total_revenue', { ascending: false })
        .limit(10);
      
      if (revenueByFT) {
        setRevenueByFirstTouch(revenueByFT.map((r: any) => ({
          source: r.ft_source,
          medium: r.ft_medium,
          total_revenue: Number(r.total_revenue || 0),
          lead_count: r.lead_count || 0,
          revenue_per_lead: r.revenue_per_lead || 0
        })));
      }

      // Fetch revenue by page and client type
      const { data: revenueByPg } = await (supabase as any)
        .from('v_revenue_by_page_client')
        .select('*')
        .order('total_revenue', { ascending: false })
        .limit(10);
      
      if (revenueByPg) {
        setRevenueByPage(revenueByPg.map((r: any) => ({
          page_path: r.page_path,
          client_type: r.client_type,
          total_revenue: Number(r.total_revenue || 0),
          lead_count: r.lead_count || 0,
          revenue_per_lead: r.revenue_per_lead || 0
        })));
      }

      // Calculate funnel data from leads
      if (leads) {
        const formViews = leads.length;
        const formSubmits = leads.length;
        const qualified = leads.filter((l: any) => ['qualified', 'converted'].includes(l.status)).length;
        const collected = collections?.length || 0;
        
        setFunnel({
          cta_clicks: formViews,
          form_views: formViews,
          form_submits: formSubmits,
          qualified: qualified,
          collected: collected,
          cta_to_view_rate: 100,
          view_to_submit_rate: 100,
          submit_to_qualified_rate: formSubmits > 0 ? (qualified / formSubmits) * 100 : 0,
          qualified_to_collected_rate: qualified > 0 ? (collected / qualified) * 100 : 0,
          overall_conversion_rate: formViews > 0 ? (collected / formViews) * 100 : 0,
        });
      }

      // Fetch alert history
      const { data: alerts } = await (supabase as any)
        .from('alert_history')
        .select('*')
        .order('triggered_at', { ascending: false })
        .limit(10);
      
      if (alerts) setAlertHistory(alerts);
      
    } catch (error) {
      console.error('Error fetching analytics:', error);
    }
  };

  const funnelChartData = funnel ? [
    { name: 'CTA Clicks', value: funnel.cta_clicks, rate: 100 },
    { name: 'Form Views', value: funnel.form_views, rate: funnel.cta_to_view_rate, dropOff: 100 - funnel.cta_to_view_rate },
    { name: 'Form Submits', value: funnel.form_submits, rate: funnel.view_to_submit_rate, dropOff: 100 - funnel.view_to_submit_rate },
    { name: 'Qualified', value: funnel.qualified, rate: funnel.submit_to_qualified_rate, dropOff: 100 - funnel.submit_to_qualified_rate },
    { name: 'Collected', value: funnel.collected, rate: funnel.qualified_to_collected_rate, dropOff: 100 - funnel.qualified_to_collected_rate },
  ] : [];

  return (
    <DashboardLayout userRole="admin">
      <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Leads Analytics</h1>
          <p className="text-muted-foreground">Track lead sources, conversions, and revenue attribution</p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="text-sm font-medium mb-2 block">Start Date</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {startDate ? format(startDate, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar mode="single" selected={startDate} onSelect={setStartDate} />
              </PopoverContent>
            </Popover>
          </div>
          
          <div className="flex-1 min-w-[200px]">
            <label className="text-sm font-medium mb-2 block">End Date</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {endDate ? format(endDate, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar mode="single" selected={endDate} onSelect={setEndDate} />
              </PopoverContent>
            </Popover>
          </div>
          
          <div className="flex-1 min-w-[200px]">
            <label className="text-sm font-medium mb-2 block">Client Type</label>
            <Select value={selectedClientType} onValueChange={setSelectedClientType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Client Types</SelectItem>
                <SelectItem value="landlords">Landlords</SelectItem>
                <SelectItem value="contractors">Contractors</SelectItem>
                <SelectItem value="small_business">Small Business</SelectItem>
                <SelectItem value="medical">Medical</SelectItem>
                <SelectItem value="attorneys">Attorneys</SelectItem>
                <SelectItem value="lenders">Lenders</SelectItem>
                <SelectItem value="government">Government</SelectItem>
                <SelectItem value="individual">Individual</SelectItem>
                <SelectItem value="investors">Investors</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex-1 min-w-[200px]">
            <label className="text-sm font-medium mb-2 block">Min Lead Score</label>
            <Select value={minLeadScore.toString()} onValueChange={(v) => setMinLeadScore(Number(v))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">All Leads</SelectItem>
                <SelectItem value="50">≥ 50 (Good)</SelectItem>
                <SelectItem value="60">≥ 60 (High Value)</SelectItem>
                <SelectItem value="70">≥ 70 (Premium)</SelectItem>
                <SelectItem value="80">≥ 80 (Excellent)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex items-end">
            <Button 
              variant="outline" 
              onClick={() => {
                setStartDate(undefined);
                setEndDate(undefined);
                setSelectedClientType("all");
                setMinLeadScore(0);
              }}
            >
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Leads</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis?.total_leads || 0}</div>
            <p className="text-xs text-muted-foreground">Form submissions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Avg Score</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis?.median_days?.toFixed(0) || 0}</div>
            <p className="text-xs text-muted-foreground">Lead quality score</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Qualified</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis?.qualified_leads || 0}</div>
            <p className="text-xs text-muted-foreground">Accepted or better</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis?.conversion_rate.toFixed(1) || 0}%</div>
            <p className="text-xs text-muted-foreground">To collected</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Collected</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${(kpis?.total_collected || 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>
      </div>

      {/* Conversion Funnel with Drop-off Rates */}
      {funnel && (
        <Card>
          <CardHeader>
            <CardTitle>Conversion Funnel</CardTitle>
            <CardDescription>
              Path from CTA click to collection with conversion rates
              {funnel.overall_conversion_rate && (
                <span className="ml-2 font-semibold text-primary">
                  Overall: {funnel.overall_conversion_rate}%
                </span>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {funnelChartData.map((step, idx) => (
                <div key={step.name}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className="text-sm font-medium">{step.name}</div>
                      <div className="text-2xl font-bold">{step.value.toLocaleString()}</div>
                    </div>
                    {idx > 0 && (
                      <div className="flex items-center gap-4">
                        <div className="text-sm">
                          <span className="text-green-600 font-semibold">{step.rate}%</span>
                          <span className="text-muted-foreground"> converted</span>
                        </div>
                        <div className="text-sm">
                          <span className="text-red-600 font-semibold">{step.dropOff?.toFixed(1)}%</span>
                          <span className="text-muted-foreground"> dropped</span>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="w-full bg-muted rounded-full h-8 relative overflow-hidden">
                    <div
                      className="bg-primary h-full transition-all duration-500"
                      style={{ 
                        width: `${idx === 0 ? 100 : ((step.value / funnelChartData[0].value) * 100)}%` 
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sources Tabs */}
      <Tabs defaultValue="first-touch">
        <TabsList>
          <TabsTrigger value="first-touch">First-Touch Sources</TabsTrigger>
          <TabsTrigger value="last-touch">Last-Touch Sources</TabsTrigger>
        </TabsList>

        <TabsContent value="first-touch">
          <Card>
            <CardHeader>
              <CardTitle>First-Touch Attribution</CardTitle>
              <CardDescription>Where leads first discovered you</CardDescription>
            </CardHeader>
            <CardContent>
              {firstTouchSources.length > 0 ? (
                <ChartContainer config={{}} className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={firstTouchSources}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="source" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="leads" fill="hsl(var(--primary))" />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              ) : (
                <p className="text-muted-foreground text-center py-8">No data available yet</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="last-touch">
          <Card>
            <CardHeader>
              <CardTitle>Last-Touch Attribution</CardTitle>
              <CardDescription>Final touchpoint before conversion</CardDescription>
            </CardHeader>
            <CardContent>
              {lastTouchSources.length > 0 ? (
                <ChartContainer config={{}} className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={lastTouchSources}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="source" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="leads" fill="hsl(var(--secondary))" />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              ) : (
                <p className="text-muted-foreground text-center py-8">No data available yet</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Revenue Attribution Section */}
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold">Revenue Attribution</h2>
          <p className="text-muted-foreground">Track which sources and pages generate the most revenue</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue by First Touch Source */}
          <Card>
            <CardHeader>
              <CardTitle>Revenue by First-Touch Source</CardTitle>
              <CardDescription>Total collected revenue attributed to initial source</CardDescription>
            </CardHeader>
            <CardContent>
              {revenueByFirstTouch.length > 0 ? (
                <>
                  <ChartContainer config={{}} className="h-[300px] mb-4">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={revenueByFirstTouch}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="source" />
                        <YAxis />
                        <Tooltip 
                          formatter={(value: number) => `$${value.toLocaleString()}`}
                        />
                        <Bar dataKey="total_revenue" fill="hsl(var(--accent))" />
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Source</TableHead>
                        <TableHead>Medium</TableHead>
                        <TableHead>Leads</TableHead>
                        <TableHead>Revenue</TableHead>
                        <TableHead>Per Lead</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {revenueByFirstTouch.slice(0, 5).map((r, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium">{r.source || 'N/A'}</TableCell>
                          <TableCell>{r.medium || 'N/A'}</TableCell>
                          <TableCell>{r.lead_count}</TableCell>
                          <TableCell className="font-semibold text-accent">
                            ${r.total_revenue.toLocaleString()}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            ${r.revenue_per_lead?.toFixed(0) || 0}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </>
              ) : (
                <p className="text-muted-foreground text-center py-8">No revenue data available yet</p>
              )}
            </CardContent>
          </Card>

          {/* Revenue by Page & Client Type */}
          <Card>
            <CardHeader>
              <CardTitle>Revenue by Page & Client Type</CardTitle>
              <CardDescription>Which landing pages generate the most revenue</CardDescription>
            </CardHeader>
            <CardContent>
              {revenueByPage.length > 0 ? (
                <>
                  <ChartContainer config={{}} className="h-[300px] mb-4">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={revenueByPage}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="client_type" />
                        <YAxis />
                        <Tooltip 
                          formatter={(value: number) => `$${value.toLocaleString()}`}
                        />
                        <Bar dataKey="total_revenue" fill="hsl(var(--primary))" />
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Page</TableHead>
                        <TableHead>Client Type</TableHead>
                        <TableHead>Leads</TableHead>
                        <TableHead>Revenue</TableHead>
                        <TableHead>Per Lead</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {revenueByPage.slice(0, 5).map((r, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium text-xs">
                            {r.page_path || 'N/A'}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{r.client_type || 'N/A'}</Badge>
                          </TableCell>
                          <TableCell>{r.lead_count}</TableCell>
                          <TableCell className="font-semibold text-primary">
                            ${r.total_revenue.toLocaleString()}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            ${r.revenue_per_lead?.toFixed(0) || 0}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </>
              ) : (
                <p className="text-muted-foreground text-center py-8">No revenue data available yet</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Leads by Page */}
      <Card>
        <CardHeader>
          <CardTitle>Leads by Landing Page</CardTitle>
          <CardDescription>Lead generation performance by page</CardDescription>
        </CardHeader>
        <CardContent>
          {leadsByPage.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Page</TableHead>
                  <TableHead className="text-right">Lead Count</TableHead>
                  <TableHead className="text-right">Sessions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leadsByPage.map((page) => (
                  <TableRow key={page.page_path}>
                    <TableCell className="font-medium">{page.page_path}</TableCell>
                    <TableCell className="text-right">{page.leads}</TableCell>
                    <TableCell className="text-right">{page.sessions}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-muted-foreground text-center py-8">No page data available yet</p>
          )}
        </CardContent>
      </Card>

      {/* Leads by CTA */}
      <Card>
        <CardHeader>
          <CardTitle>Leads by Call-to-Action</CardTitle>
          <CardDescription>Performance of different CTA buttons</CardDescription>
        </CardHeader>
        <CardContent>
          {leadsByCTA.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>CTA</TableHead>
                  <TableHead className="text-right">Lead Count</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leadsByCTA.map((cta) => (
                  <TableRow key={cta.cta_id}>
                    <TableCell className="font-medium">{cta.cta_id}</TableCell>
                    <TableCell className="text-right">{cta.leads}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-muted-foreground text-center py-8">No CTA data available yet</p>
          )}
        </CardContent>
      </Card>

      {/* Alert History */}
      {alertHistory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Conversion Alerts</CardTitle>
            <CardDescription>Automated alerts when conversion rates drop below thresholds</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {alertHistory.map((alert) => (
                <div key={alert.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <div className="flex-1">
                    <p className="font-medium">{alert.alert_message}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(alert.triggered_at).toLocaleString()}
                    </p>
                  </div>
                  <Badge variant={alert.resolved_at ? 'secondary' : 'destructive'}>
                    {alert.resolved_at ? 'Resolved' : 'Active'}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* CTA Performance Analysis */}
      <Card>
        <CardHeader>
          <CardTitle>CTA Performance Analysis</CardTitle>
          <CardDescription>Detailed conversion rates and revenue by CTA</CardDescription>
        </CardHeader>
        <CardContent>
          {ctaPerformance.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>CTA ID</TableHead>
                  <TableHead>Page</TableHead>
                  <TableHead className="text-right">Clicks</TableHead>
                  <TableHead className="text-right">Submit Rate</TableHead>
                  <TableHead className="text-right">Qualified Rate</TableHead>
                  <TableHead className="text-right">Revenue/Click</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ctaPerformance.map((cta) => (
                  <TableRow key={`${cta.cta_id}-${cta.page_path}`}>
                    <TableCell className="font-medium">{cta.cta_id}</TableCell>
                    <TableCell className="text-xs">{cta.page_path}</TableCell>
                    <TableCell className="text-right">{cta.clicks}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={cta.click_to_submit_rate > 20 ? 'default' : 'secondary'}>
                        {cta.click_to_submit_rate}%
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant={cta.click_to_qualified_rate > 15 ? 'default' : 'secondary'}>
                        {cta.click_to_qualified_rate}%
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      ${cta.revenue_per_click.toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-muted-foreground text-center py-8">No CTA data available yet</p>
          )}
        </CardContent>
      </Card>

      {/* Cohort Analysis Tabs */}
      <Tabs defaultValue="by-client-type">
        <TabsList>
          <TabsTrigger value="by-client-type">By Client Type</TabsTrigger>
          <TabsTrigger value="by-source">By Traffic Source</TabsTrigger>
        </TabsList>

        <TabsContent value="by-client-type">
          <Card>
            <CardHeader>
              <CardTitle>Cohort Analysis by Client Type</CardTitle>
              <CardDescription>Conversion rates segmented by client industry</CardDescription>
            </CardHeader>
            <CardContent>
              {cohortByClientType.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Client Type</TableHead>
                      <TableHead className="text-right">CTA Clicks</TableHead>
                      <TableHead className="text-right">Submits</TableHead>
                      <TableHead className="text-right">View→Submit</TableHead>
                      <TableHead className="text-right">Submit→Qualified</TableHead>
                      <TableHead className="text-right">Revenue</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cohortByClientType.map((cohort) => (
                      <TableRow key={cohort.client_type}>
                        <TableCell className="font-medium capitalize">
                          {cohort.client_type?.replace('_', ' ') || 'Unknown'}
                        </TableCell>
                        <TableCell className="text-right">{cohort.cta_clicks}</TableCell>
                        <TableCell className="text-right">{cohort.form_submits}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant={cohort.view_to_submit_rate > 25 ? 'default' : 'secondary'}>
                            {cohort.view_to_submit_rate}%
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant={cohort.submit_to_qualified_rate > 40 ? 'default' : 'secondary'}>
                            {cohort.submit_to_qualified_rate}%
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          ${cohort.total_collected.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-muted-foreground text-center py-8">No cohort data available yet</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="by-source">
          <Card>
            <CardHeader>
              <CardTitle>Cohort Analysis by Traffic Source</CardTitle>
              <CardDescription>Conversion rates segmented by acquisition channel</CardDescription>
            </CardHeader>
            <CardContent>
              {cohortBySource.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Source</TableHead>
                      <TableHead>Medium</TableHead>
                      <TableHead className="text-right">CTA Clicks</TableHead>
                      <TableHead className="text-right">Submits</TableHead>
                      <TableHead className="text-right">View→Submit</TableHead>
                      <TableHead className="text-right">Submit→Qualified</TableHead>
                      <TableHead className="text-right">Revenue</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cohortBySource.map((cohort) => (
                      <TableRow key={`${cohort.source}-${cohort.medium}`}>
                        <TableCell className="font-medium">{cohort.source}</TableCell>
                        <TableCell>{cohort.medium}</TableCell>
                        <TableCell className="text-right">{cohort.cta_clicks}</TableCell>
                        <TableCell className="text-right">{cohort.form_submits}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant={cohort.view_to_submit_rate > 25 ? 'default' : 'secondary'}>
                            {cohort.view_to_submit_rate}%
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant={cohort.submit_to_qualified_rate > 40 ? 'default' : 'secondary'}>
                            {cohort.submit_to_qualified_rate}%
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          ${cohort.total_collected.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-muted-foreground text-center py-8">No source data available yet</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Recent Leads */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Leads</CardTitle>
          <CardDescription>Latest form submissions</CardDescription>
        </CardHeader>
        <CardContent>
          {recentLeads.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Client Type</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Source</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentLeads.map((lead) => (
                  <TableRow key={lead.id}>
                    <TableCell>{new Date(lead.created_at).toLocaleDateString()}</TableCell>
                    <TableCell className="font-medium">{lead.full_name}</TableCell>
                    <TableCell>{lead.email}</TableCell>
                    <TableCell>{lead.state}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{lead.client_type || 'N/A'}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={
                          (lead.lead_score || 0) >= 70 ? "default" :
                          (lead.lead_score || 0) >= 60 ? "secondary" :
                          "outline"
                        }
                      >
                        {lead.lead_score || 0}
                      </Badge>
                    </TableCell>
                    <TableCell>${lead.judgment_amount || 'N/A'}</TableCell>
                    <TableCell>
                      <Badge variant={lead.status === 'collected' ? 'default' : 'secondary'}>
                        {lead.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">{lead.ft_source || '(direct)'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-muted-foreground text-center py-8">No leads yet</p>
          )}
        </CardContent>
      </Card>
    </div>
  </DashboardLayout>
  );
}
