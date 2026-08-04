import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Activity, Zap, Eye, Clock, TrendingUp, TrendingDown } from "lucide-react";

interface WebVital {
  name: string;
  value: number;
  rating: "good" | "needs-improvement" | "poor";
  delta: number;
}

interface PageMetrics {
  path: string;
  fcp: number;
  lcp: number;
  cls: number;
  fid: number;
  ttfb: number;
  score: number;
}

export default function SEOMetrics() {
  const [vitals, setVitals] = useState<WebVital[]>([]);
  const [pageMetrics, setPageMetrics] = useState<PageMetrics[]>([]);
  const [overallScore, setOverallScore] = useState(0);

  useEffect(() => {
    // Track Core Web Vitals using Web Vitals API
    if ('PerformanceObserver' in window) {
      // Track LCP (Largest Contentful Paint)
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1] as any;
        updateVital('LCP', lastEntry.renderTime || lastEntry.loadTime);
      });
      lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });

      // Track FID (First Input Delay)
      const fidObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry: any) => {
          updateVital('FID', entry.processingStart - entry.startTime);
        });
      });
      fidObserver.observe({ type: 'first-input', buffered: true });

      // Track CLS (Cumulative Layout Shift)
      let clsValue = 0;
      const clsObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as any[]) {
          if (!entry.hadRecentInput) {
            clsValue += entry.value;
            updateVital('CLS', clsValue);
          }
        }
      });
      clsObserver.observe({ type: 'layout-shift', buffered: true });

      // Track FCP (First Contentful Paint)
      const fcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry: any) => {
          updateVital('FCP', entry.startTime);
        });
      });
      fcpObserver.observe({ type: 'paint', buffered: true });

      // Track TTFB (Time to First Byte)
      const navEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      if (navEntry) {
        updateVital('TTFB', navEntry.responseStart - navEntry.requestStart);
      }
    }

    // Load historical page metrics
    loadPageMetrics();
  }, []);

  const updateVital = (name: string, value: number) => {
    const rating = getRating(name, value);
    setVitals(prev => {
      const existing = prev.find(v => v.name === name);
      if (existing) {
        return prev.map(v => 
          v.name === name 
            ? { ...v, value, rating, delta: value - v.value }
            : v
        );
      }
      return [...prev, { name, value, rating, delta: 0 }];
    });
    
    // Calculate overall score
    calculateOverallScore();
  };

  const getRating = (metric: string, value: number): "good" | "needs-improvement" | "poor" => {
    const thresholds: Record<string, [number, number]> = {
      LCP: [2500, 4000],
      FID: [100, 300],
      CLS: [0.1, 0.25],
      FCP: [1800, 3000],
      TTFB: [800, 1800],
    };

    const [good, poor] = thresholds[metric] || [0, 0];
    if (value <= good) return "good";
    if (value <= poor) return "needs-improvement";
    return "poor";
  };

  const calculateOverallScore = () => {
    setVitals(current => {
      if (current.length === 0) return current;
      
      const scores = current.map(v => {
        if (v.rating === "good") return 100;
        if (v.rating === "needs-improvement") return 50;
        return 0;
      });
      
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
      setOverallScore(Math.round(avg));
      return current;
    });
  };

  const loadPageMetrics = () => {
    // In production, this would fetch from analytics backend
    const mockMetrics: PageMetrics[] = [
      { path: '/', fcp: 1200, lcp: 2100, cls: 0.05, fid: 50, ttfb: 400, score: 95 },
      { path: '/blog', fcp: 1400, lcp: 2300, cls: 0.08, fid: 60, ttfb: 450, score: 92 },
      { path: '/services-overview', fcp: 1300, lcp: 2200, cls: 0.06, fid: 55, ttfb: 420, score: 94 },
      { path: '/contact-us', fcp: 1100, lcp: 1900, cls: 0.04, fid: 45, ttfb: 380, score: 97 },
      { path: '/submit-your-case', fcp: 1500, lcp: 2400, cls: 0.09, fid: 65, ttfb: 480, score: 90 },
    ];
    setPageMetrics(mockMetrics);
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return "text-green-600";
    if (score >= 50) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreBadge = (rating: string) => {
    if (rating === "good") return <Badge className="bg-green-600">Good</Badge>;
    if (rating === "needs-improvement") return <Badge className="bg-yellow-600">Needs Improvement</Badge>;
    return <Badge variant="destructive">Poor</Badge>;
  };

  const formatValue = (metric: string, value: number) => {
    if (metric === 'CLS') return value.toFixed(3);
    return `${Math.round(value)}ms`;
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">SEO & Performance Metrics</h1>
        <p className="text-muted-foreground">Monitor Core Web Vitals and page performance</p>
      </div>

      {/* Overall Score */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Overall Performance Score
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className={`text-6xl font-bold ${getScoreColor(overallScore)}`}>
              {overallScore}
            </div>
            <div className="flex-1">
              <Progress value={overallScore} className="h-4" />
              <p className="text-sm text-muted-foreground mt-2">
                {overallScore >= 90 && "Excellent performance!"}
                {overallScore >= 50 && overallScore < 90 && "Good, but room for improvement"}
                {overallScore < 50 && "Needs attention"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="vitals" className="space-y-4">
        <TabsList>
          <TabsTrigger value="vitals">Core Web Vitals</TabsTrigger>
          <TabsTrigger value="pages">Page Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="vitals" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {vitals.map((vital) => (
              <Card key={vital.name}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">{vital.name}</CardTitle>
                  {vital.name === 'LCP' && <Eye className="h-4 w-4 text-muted-foreground" />}
                  {vital.name === 'FID' && <Zap className="h-4 w-4 text-muted-foreground" />}
                  {vital.name === 'CLS' && <Activity className="h-4 w-4 text-muted-foreground" />}
                  {vital.name === 'FCP' && <Clock className="h-4 w-4 text-muted-foreground" />}
                  {vital.name === 'TTFB' && <TrendingUp className="h-4 w-4 text-muted-foreground" />}
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatValue(vital.name, vital.value)}</div>
                  <div className="flex items-center justify-between mt-2">
                    {getScoreBadge(vital.rating)}
                    {vital.delta !== 0 && (
                      <div className="flex items-center text-xs">
                        {vital.delta > 0 ? (
                          <TrendingDown className="h-3 w-3 text-red-600 mr-1" />
                        ) : (
                          <TrendingUp className="h-3 w-3 text-green-600 mr-1" />
                        )}
                        <span>{Math.abs(Math.round(vital.delta))}ms</span>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    {vital.name === 'LCP' && 'Largest Contentful Paint'}
                    {vital.name === 'FID' && 'First Input Delay'}
                    {vital.name === 'CLS' && 'Cumulative Layout Shift'}
                    {vital.name === 'FCP' && 'First Contentful Paint'}
                    {vital.name === 'TTFB' && 'Time to First Byte'}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>What do these metrics mean?</CardTitle>
              <CardDescription>Understanding Core Web Vitals</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-1">LCP - Largest Contentful Paint</h4>
                <p className="text-sm text-muted-foreground">
                  Measures loading performance. Good LCP is 2.5s or less.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-1">FID - First Input Delay</h4>
                <p className="text-sm text-muted-foreground">
                  Measures interactivity. Good FID is 100ms or less.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-1">CLS - Cumulative Layout Shift</h4>
                <p className="text-sm text-muted-foreground">
                  Measures visual stability. Good CLS is 0.1 or less.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-1">FCP - First Contentful Paint</h4>
                <p className="text-sm text-muted-foreground">
                  Time until first content appears. Good FCP is 1.8s or less.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-1">TTFB - Time to First Byte</h4>
                <p className="text-sm text-muted-foreground">
                  Server response time. Good TTFB is 800ms or less.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pages" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Page Performance Breakdown</CardTitle>
              <CardDescription>Individual page metrics and scores</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {pageMetrics.map((page) => (
                  <div key={page.path} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-semibold">{page.path}</h4>
                      <div className={`text-2xl font-bold ${getScoreColor(page.score)}`}>
                        {page.score}
                      </div>
                    </div>
                    <div className="grid grid-cols-5 gap-2 text-xs">
                      <div>
                        <p className="text-muted-foreground">FCP</p>
                        <p className="font-semibold">{page.fcp}ms</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">LCP</p>
                        <p className="font-semibold">{page.lcp}ms</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">CLS</p>
                        <p className="font-semibold">{page.cls.toFixed(3)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">FID</p>
                        <p className="font-semibold">{page.fid}ms</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">TTFB</p>
                        <p className="font-semibold">{page.ttfb}ms</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
    </DashboardLayout>
  );
}
