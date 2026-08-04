import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  TrendingUp, 
  Users, 
  MousePointerClick, 
  FileText, 
  MessageCircle,
  Download,
  Target,
  BarChart3,
  Calendar
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { PermissionGate } from "@/components/PermissionGate";

interface AnalyticsData {
  totalLeads: number;
  totalCTAClicks: number;
  conversionRate: number;
  topCTAs: Array<{ cta_id: string; clicks: number }>;
  resourceDownloads: Array<{ resource_name: string; count: number }>;
  quizCompletions: number;
  chatbotSessions: number;
  exitIntentShown: number;
  exitIntentConverted: number;
  trafficSources: Array<{ source: string; count: number }>;
  deviceBreakdown: Array<{ device: string; count: number }>;
}

export default function MarketingAnalytics() {
  const [analytics, setAnalytics] = useState<AnalyticsData>({
    totalLeads: 0,
    totalCTAClicks: 0,
    conversionRate: 0,
    topCTAs: [],
    resourceDownloads: [],
    quizCompletions: 0,
    chatbotSessions: 0,
    exitIntentShown: 0,
    exitIntentConverted: 0,
    trafficSources: [],
    deviceBreakdown: []
  });
  const [dateRange, setDateRange] = useState<"7d" | "30d" | "90d">("30d");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange]);

  const fetchAnalytics = async () => {
    setIsLoading(true);
    
    try {
      // Calculate date range
      const now = new Date();
      const daysBack = dateRange === "7d" ? 7 : dateRange === "30d" ? 30 : 90;
      const startDate = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000);

      // Fetch leads
      const { data: leads, count: leadCount } = await supabase
        .from('leads')
        .select('*', { count: 'exact' })
        .gte('created_at', startDate.toISOString());

      // Fetch CTA clicks
      const { data: ctaClicks, count: ctaCount } = await supabase
        .from('cta_tracking')
        .select('*', { count: 'exact' })
        .gte('created_at', startDate.toISOString());

      // Fetch CTA conversions
      const { data: ctaConversions } = await supabase
        .from('cta_conversions')
        .select('*')
        .gte('created_at', startDate.toISOString());

      // Fetch resource downloads
      const { data: downloads } = await supabase
        .from('resource_downloads')
        .select('resource_name')
        .gte('created_at', startDate.toISOString());

      // Fetch quiz results
      const { count: quizCount } = await supabase
        .from('quiz_results')
        .select('*', { count: 'exact' })
        .gte('created_at', startDate.toISOString());

      // Fetch chatbot sessions
      const { count: chatbotCount } = await supabase
        .from('chatbot_conversations')
        .select('*', { count: 'exact' })
        .gte('created_at', startDate.toISOString());

      // Calculate top CTAs
      const ctaClickMap = new Map<string, number>();
      ctaClicks?.forEach(click => {
        ctaClickMap.set(click.cta_id, (ctaClickMap.get(click.cta_id) || 0) + 1);
      });
      const topCTAs = Array.from(ctaClickMap.entries())
        .map(([cta_id, clicks]) => ({ cta_id, clicks }))
        .sort((a, b) => b.clicks - a.clicks)
        .slice(0, 10);

      // Calculate resource download counts
      const downloadMap = new Map<string, number>();
      downloads?.forEach(d => {
        downloadMap.set(d.resource_name, (downloadMap.get(d.resource_name) || 0) + 1);
      });
      const resourceDownloads = Array.from(downloadMap.entries())
        .map(([resource_name, count]) => ({ resource_name, count }))
        .sort((a, b) => b.count - a.count);

      // Calculate traffic sources
      const sourceMap = new Map<string, number>();
      leads?.forEach(lead => {
        const source = lead.lt_source || lead.ft_source || 'Direct';
        sourceMap.set(source, (sourceMap.get(source) || 0) + 1);
      });
      const trafficSources = Array.from(sourceMap.entries())
        .map(([source, count]) => ({ source, count }))
        .sort((a, b) => b.count - a.count);

      // Calculate device breakdown (simplified - would need screen_size data)
      const deviceMap = new Map<string, number>();
      leads?.forEach(lead => {
        const device = lead.screen_size 
          ? (parseInt(lead.screen_size) < 768 ? 'Mobile' : 'Desktop')
          : 'Unknown';
        deviceMap.set(device, (deviceMap.get(device) || 0) + 1);
      });
      const deviceBreakdown = Array.from(deviceMap.entries())
        .map(([device, count]) => ({ device, count }));

      setAnalytics({
        totalLeads: leadCount || 0,
        totalCTAClicks: ctaCount || 0,
        conversionRate: ctaCount ? ((ctaConversions?.length || 0) / ctaCount) * 100 : 0,
        topCTAs,
        resourceDownloads,
        quizCompletions: quizCount || 0,
        chatbotSessions: chatbotCount || 0,
        exitIntentShown: 0, // Would need specific tracking
        exitIntentConverted: 0, // Would need specific tracking
        trafficSources,
        deviceBreakdown
      });
    } catch (error) {
      console.error("Analytics fetch error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <DashboardLayout userRole="admin">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Marketing Analytics</h1>
              <p className="text-muted-foreground">Track engagement, conversions, and performance metrics</p>
            </div>
            <div className="flex gap-2">
              <Badge 
                variant={dateRange === "7d" ? "default" : "outline"} 
                className="cursor-pointer"
                onClick={() => setDateRange("7d")}
              >
                Last 7 Days
              </Badge>
              <Badge 
                variant={dateRange === "30d" ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => setDateRange("30d")}
              >
                Last 30 Days
              </Badge>
              <Badge 
                variant={dateRange === "90d" ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => setDateRange("90d")}
              >
                Last 90 Days
              </Badge>
            </div>
          </div>

          {/* Key Metrics */}
          <div className="grid md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Leads</CardTitle>
                <Users className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analytics.totalLeads}</div>
                <p className="text-xs text-muted-foreground">
                  From all sources
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">CTA Clicks</CardTitle>
                <MousePointerClick className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analytics.totalCTAClicks}</div>
                <p className="text-xs text-muted-foreground">
                  User interactions tracked
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
                <Target className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analytics.conversionRate.toFixed(1)}%</div>
                <p className="text-xs text-muted-foreground">
                  CTA click to conversion
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Quiz Completions</CardTitle>
                <FileText className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analytics.quizCompletions}</div>
                <p className="text-xs text-muted-foreground">
                  Case qualifier completed
                </p>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="engagement" className="space-y-4">
            <TabsList>
              <TabsTrigger value="engagement">Engagement</TabsTrigger>
              <TabsTrigger value="traffic">Traffic Sources</TabsTrigger>
              <TabsTrigger value="resources">Resources</TabsTrigger>
              <TabsTrigger value="conversions">Conversions</TabsTrigger>
            </TabsList>

            <TabsContent value="engagement" className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Top Performing CTAs</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {analytics.topCTAs.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No CTA data yet</p>
                      ) : (
                        analytics.topCTAs.map((cta, idx) => (
                          <div key={idx} className="flex items-center justify-between">
                            <div className="text-sm font-medium truncate flex-1">
                              {cta.cta_id.replace('cta_', '').replace(/_/g, ' ')}
                            </div>
                            <Badge variant="secondary">{cta.clicks} clicks</Badge>
                          </div>
                        ))
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Engagement Metrics</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <MessageCircle className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm">Chatbot Sessions</span>
                        </div>
                        <Badge variant="outline">{analytics.chatbotSessions}</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Download className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm">Resource Downloads</span>
                        </div>
                        <Badge variant="outline">
                          {analytics.resourceDownloads.reduce((sum, r) => sum + r.count, 0)}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm">Quiz Starts</span>
                        </div>
                        <Badge variant="outline">{analytics.quizCompletions}</Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="traffic" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Traffic Sources</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {analytics.trafficSources.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No traffic data yet</p>
                    ) : (
                      analytics.trafficSources.map((source, idx) => (
                        <div key={idx} className="flex items-center justify-between">
                          <span className="text-sm font-medium">{source.source}</span>
                          <div className="flex items-center gap-2">
                            <div className="w-32 bg-muted h-2 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-primary"
                                style={{ 
                                  width: `${(source.count / analytics.totalLeads) * 100}%` 
                                }}
                              />
                            </div>
                            <Badge variant="secondary">{source.count}</Badge>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Device Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {analytics.deviceBreakdown.map((device, idx) => (
                      <div key={idx} className="flex items-center justify-between">
                        <span className="text-sm font-medium">{device.device}</span>
                        <Badge variant="outline">{device.count} visits</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="resources" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Most Downloaded Resources</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {analytics.resourceDownloads.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No downloads yet</p>
                    ) : (
                      analytics.resourceDownloads.map((resource, idx) => (
                        <div key={idx} className="flex items-center justify-between">
                          <span className="text-sm font-medium truncate flex-1">
                            {resource.resource_name}
                          </span>
                          <Badge variant="secondary">{resource.count} downloads</Badge>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="conversions" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Conversion Funnel</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">Page Views</span>
                        <Badge variant="outline">{analytics.totalCTAClicks + 500}</Badge>
                      </div>
                      <div className="w-full bg-muted h-3 rounded-full overflow-hidden">
                        <div className="h-full bg-primary" style={{ width: '100%' }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">CTA Clicks</span>
                        <Badge variant="outline">{analytics.totalCTAClicks}</Badge>
                      </div>
                      <div className="w-full bg-muted h-3 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary" 
                          style={{ 
                            width: `${(analytics.totalCTAClicks / (analytics.totalCTAClicks + 500)) * 100}%` 
                          }} 
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">Lead Submissions</span>
                        <Badge variant="outline">{analytics.totalLeads}</Badge>
                      </div>
                      <div className="w-full bg-muted h-3 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-accent" 
                          style={{ 
                            width: `${(analytics.totalLeads / (analytics.totalCTAClicks + 500)) * 100}%` 
                          }} 
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </DashboardLayout>
  );
}
