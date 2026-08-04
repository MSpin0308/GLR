import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import { 
  Users, CheckCircle, DollarSign, TrendingUp, MousePointerClick, 
  FileText, MessageCircle, Download, Target
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";

interface KPIData {
  total_leads: number;
  qualified_leads: number;
  collected_leads: number;
  conversion_rate: number;
  total_collected: number;
  totalCTAClicks: number;
  resourceDownloads: number;
  quizCompletions: number;
  chatbotSessions: number;
}

interface SourceData {
  source: string;
  medium: string;
  leads: number;
}

interface CTAPerformance {
  cta_id: string;
  page_path: string;
  clicks: number;
  form_views: number;
  form_submits: number;
  click_to_submit_rate: number;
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

export default function MarketingDashboard() {
  const navigate = useNavigate();
  const [dateRange, setDateRange] = useState<"7d" | "30d" | "90d">("30d");
  const [isLoading, setIsLoading] = useState(true);
  const [kpis, setKPIs] = useState<KPIData | null>(null);
  const [firstTouchSources, setFirstTouchSources] = useState<SourceData[]>([]);
  const [lastTouchSources, setLastTouchSources] = useState<SourceData[]>([]);
  const [ctaPerformance, setCTAPerformance] = useState<CTAPerformance[]>([]);
  const [funnel, setFunnel] = useState<FunnelData | null>(null);

  useEffect(() => {
    fetchAllData();
  }, [dateRange]);

  const fetchAllData = async () => {
    setIsLoading(true);
    try {
      const now = new Date();
      const daysBack = dateRange === "7d" ? 7 : dateRange === "30d" ? 30 : 90;
      const startDate = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000);

      // Fetch leads data
      const { data: leads, count: leadCount } = await supabase
        .from('leads')
        .select('*, collections(amount_collected)', { count: 'exact' })
        .gte('created_at', startDate.toISOString());

      const qualifiedLeads = leads?.filter(l => l.status === 'qualified' || l.status === 'converted') || [];
      const collectedLeads = leads?.filter(l => (l.collections as any)?.length > 0) || [];
      const totalCollected = collectedLeads.reduce((sum, l) => 
        sum + ((l.collections as any)?.[0]?.amount_collected || 0), 0
      );

      // Fetch CTA clicks
      const { count: ctaCount } = await supabase
        .from('cta_tracking')
        .select('*', { count: 'exact' })
        .gte('created_at', startDate.toISOString());

      // Fetch resource downloads
      const { count: downloadCount } = await supabase
        .from('resource_downloads')
        .select('*', { count: 'exact' })
        .gte('created_at', startDate.toISOString());

      // Fetch quiz completions
      const { count: quizCount } = await supabase
        .from('quiz_results')
        .select('*', { count: 'exact' })
        .gte('created_at', startDate.toISOString());

      // Fetch chatbot sessions
      const { count: chatbotCount } = await supabase
        .from('chatbot_conversations')
        .select('*', { count: 'exact' })
        .gte('created_at', startDate.toISOString());

      // Set KPIs
      setKPIs({
        total_leads: leadCount || 0,
        qualified_leads: qualifiedLeads.length,
        collected_leads: collectedLeads.length,
        conversion_rate: leadCount ? (qualifiedLeads.length / leadCount) * 100 : 0,
        total_collected: totalCollected,
        totalCTAClicks: ctaCount || 0,
        resourceDownloads: downloadCount || 0,
        quizCompletions: quizCount || 0,
        chatbotSessions: chatbotCount || 0,
      });

      // Calculate first touch sources
      const ftMap = new Map<string, number>();
      leads?.forEach(lead => {
        const key = `${lead.ft_source || 'Direct'}|${lead.ft_medium || 'None'}`;
        ftMap.set(key, (ftMap.get(key) || 0) + 1);
      });
      const ftSources = Array.from(ftMap.entries())
        .map(([key, leads]) => {
          const [source, medium] = key.split('|');
          return { source, medium, leads };
        })
        .sort((a, b) => b.leads - a.leads);
      setFirstTouchSources(ftSources);

      // Calculate last touch sources
      const ltMap = new Map<string, number>();
      leads?.forEach(lead => {
        const key = `${lead.lt_source || 'Direct'}|${lead.lt_medium || 'None'}`;
        ltMap.set(key, (ltMap.get(key) || 0) + 1);
      });
      const ltSources = Array.from(ltMap.entries())
        .map(([key, leads]) => {
          const [source, medium] = key.split('|');
          return { source, medium, leads };
        })
        .sort((a, b) => b.leads - a.leads);
      setLastTouchSources(ltSources);

      // Fetch CTA performance
      const { data: ctaClicks } = await supabase
        .from('cta_tracking')
        .select('cta_id, page_path, session_id')
        .gte('created_at', startDate.toISOString());

      const { data: ctaConversions } = await supabase
        .from('cta_conversions')
        .select('*')
        .gte('created_at', startDate.toISOString());

      const ctaMap = new Map<string, CTAPerformance>();
      ctaClicks?.forEach(click => {
        const key = `${click.cta_id}|${click.page_path}`;
        const existing = ctaMap.get(key) || {
          cta_id: click.cta_id,
          page_path: click.page_path,
          clicks: 0,
          form_views: 0,
          form_submits: 0,
          click_to_submit_rate: 0,
        };
        existing.clicks++;
        ctaMap.set(key, existing);
      });

      ctaConversions?.forEach(conv => {
        const key = `${conv.cta_id}|Unknown`;
        const existing = ctaMap.get(key);
        if (existing) {
          if (conv.conversion_type === 'form_view') existing.form_views++;
          if (conv.conversion_type === 'form_submit') existing.form_submits++;
        }
      });

      const ctaPerf = Array.from(ctaMap.values())
        .map(cta => ({
          ...cta,
          click_to_submit_rate: cta.clicks > 0 ? (cta.form_submits / cta.clicks) * 100 : 0,
        }))
        .sort((a, b) => b.clicks - a.clicks)
        .slice(0, 10);
      setCTAPerformance(ctaPerf);

      // Calculate funnel
      const formViews = ctaConversions?.filter(c => c.conversion_type === 'form_view').length || 0;
      const formSubmits = ctaConversions?.filter(c => c.conversion_type === 'form_submit').length || 0;
      
      setFunnel({
        cta_clicks: ctaCount || 0,
        form_views: formViews,
        form_submits: formSubmits,
        qualified: qualifiedLeads.length,
        collected: collectedLeads.length,
        cta_to_view_rate: ctaCount ? (formViews / ctaCount) * 100 : 0,
        view_to_submit_rate: formViews ? (formSubmits / formViews) * 100 : 0,
        submit_to_qualified_rate: formSubmits ? (qualifiedLeads.length / formSubmits) * 100 : 0,
        qualified_to_collected_rate: qualifiedLeads.length ? (collectedLeads.length / qualifiedLeads.length) * 100 : 0,
        overall_conversion_rate: ctaCount ? (collectedLeads.length / ctaCount) * 100 : 0,
      });

    } catch (error) {
      console.error("Error fetching marketing data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Marketing Dashboard</h1>
          <p className="text-muted-foreground">Comprehensive marketing and lead analytics</p>
        </div>
        <Select value={dateRange} onValueChange={(val) => setDateRange(val as any)}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Leads</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis?.total_leads || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Qualified</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis?.qualified_leads || 0}</div>
            <p className="text-xs text-muted-foreground">
              {kpis?.conversion_rate.toFixed(1)}% conversion
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">CTA Clicks</CardTitle>
            <MousePointerClick className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis?.totalCTAClicks || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Collected</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis?.collected_leads || 0}</div>
            <p className="text-xs text-muted-foreground">
              ${kpis?.total_collected.toLocaleString() || 0}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Engagement</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(kpis?.resourceDownloads || 0) + (kpis?.quizCompletions || 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              {kpis?.chatbotSessions || 0} chatbot sessions
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabbed Content */}
      <Tabs defaultValue="attribution" className="space-y-4">
        <TabsList>
          <TabsTrigger value="attribution">Lead Attribution</TabsTrigger>
          <TabsTrigger value="engagement">Engagement</TabsTrigger>
          <TabsTrigger value="funnel">Conversion Funnel</TabsTrigger>
        </TabsList>

        {/* Lead Attribution Tab */}
        <TabsContent value="attribution" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {/* First Touch Attribution */}
            <Card>
              <CardHeader>
                <CardTitle>First Touch Attribution</CardTitle>
                <CardDescription>Where leads first discovered us</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Source</TableHead>
                      <TableHead>Medium</TableHead>
                      <TableHead className="text-right">Leads</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {firstTouchSources.slice(0, 5).map((source, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{source.source}</TableCell>
                        <TableCell>{source.medium}</TableCell>
                        <TableCell className="text-right">{source.leads}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Last Touch Attribution */}
            <Card>
              <CardHeader>
                <CardTitle>Last Touch Attribution</CardTitle>
                <CardDescription>Final touchpoint before conversion</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Source</TableHead>
                      <TableHead>Medium</TableHead>
                      <TableHead className="text-right">Leads</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lastTouchSources.slice(0, 5).map((source, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{source.source}</TableCell>
                        <TableCell>{source.medium}</TableCell>
                        <TableCell className="text-right">{source.leads}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>

          {/* CTA Performance */}
          <Card>
            <CardHeader>
              <CardTitle>Top CTA Performance</CardTitle>
              <CardDescription>Call-to-action effectiveness by page</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>CTA ID</TableHead>
                    <TableHead>Page</TableHead>
                    <TableHead className="text-right">Clicks</TableHead>
                    <TableHead className="text-right">Form Views</TableHead>
                    <TableHead className="text-right">Submits</TableHead>
                    <TableHead className="text-right">CVR</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ctaPerformance.map((cta, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{cta.cta_id}</TableCell>
                      <TableCell className="text-sm">{cta.page_path}</TableCell>
                      <TableCell className="text-right">{cta.clicks}</TableCell>
                      <TableCell className="text-right">{cta.form_views}</TableCell>
                      <TableCell className="text-right">{cta.form_submits}</TableCell>
                      <TableCell className="text-right">
                        <Badge variant={cta.click_to_submit_rate > 10 ? "default" : "secondary"}>
                          {cta.click_to_submit_rate.toFixed(1)}%
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Engagement Tab */}
        <TabsContent value="engagement" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Resource Downloads</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold">{kpis?.resourceDownloads || 0}</div>
                <p className="text-sm text-muted-foreground mt-2">
                  Total downloads in selected period
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Quiz Completions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold">{kpis?.quizCompletions || 0}</div>
                <p className="text-sm text-muted-foreground mt-2">
                  Case qualifier completions
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Chatbot Sessions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold">{kpis?.chatbotSessions || 0}</div>
                <p className="text-sm text-muted-foreground mt-2">
                  AI assistant interactions
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Funnel Tab */}
        <TabsContent value="funnel" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Conversion Funnel</CardTitle>
              <CardDescription>End-to-end conversion flow</CardDescription>
            </CardHeader>
            <CardContent>
              {funnel && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                    <div>
                      <div className="text-sm text-muted-foreground">CTA Clicks</div>
                      <div className="text-2xl font-bold">{funnel.cta_clicks}</div>
                    </div>
                    <div className="text-sm text-muted-foreground">100%</div>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                    <div>
                      <div className="text-sm text-muted-foreground">Form Views</div>
                      <div className="text-2xl font-bold">{funnel.form_views}</div>
                    </div>
                    <Badge>{funnel.cta_to_view_rate.toFixed(1)}%</Badge>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                    <div>
                      <div className="text-sm text-muted-foreground">Form Submits</div>
                      <div className="text-2xl font-bold">{funnel.form_submits}</div>
                    </div>
                    <Badge>{funnel.view_to_submit_rate.toFixed(1)}%</Badge>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                    <div>
                      <div className="text-sm text-muted-foreground">Qualified</div>
                      <div className="text-2xl font-bold">{funnel.qualified}</div>
                    </div>
                    <Badge>{funnel.submit_to_qualified_rate.toFixed(1)}%</Badge>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-primary text-primary-foreground rounded-lg">
                    <div>
                      <div className="text-sm">Collected</div>
                      <div className="text-2xl font-bold">{funnel.collected}</div>
                    </div>
                    <Badge variant="secondary">{funnel.overall_conversion_rate.toFixed(2)}%</Badge>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
    </DashboardLayout>
  );
}
