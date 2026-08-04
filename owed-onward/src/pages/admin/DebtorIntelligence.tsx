import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ArrowLeft, FileText, AlertCircle, Search, Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { DebtorIntelligenceSummary } from "@/components/creditor/DebtorIntelligenceSummary";
import { ManualAccurintEntryForm } from "@/components/admin/ManualAccurintEntryForm";
import { ManualWorkNumberEntryForm } from "@/components/admin/ManualWorkNumberEntryForm";
import { MonitoringTimeline } from "@/components/admin/MonitoringTimeline";
import { MonitoringAlerts } from "@/components/admin/MonitoringAlerts";
import { ResearchCostsSummary } from "@/components/admin/ResearchCostsSummary";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export default function DebtorIntelligence() {
  const { caseId } = useParams<{ caseId: string }>();
  const navigate = useNavigate();
  const [lookupLoading, setLookupLoading] = useState(false);
  const [county, setCounty] = useState("");
  const [state, setState] = useState("");
  const [tloDialogOpen, setTloDialogOpen] = useState(false);
  const [workNumberDialogOpen, setWorkNumberDialogOpen] = useState(false);

  // Fetch case data
  const { data: caseData, isLoading: caseLoading } = useQuery({
    queryKey: ["case", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cases")
        .select(`
          *,
          debtor_profiles (*)
        `)
        .eq("id", caseId)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  // Fetch intelligence leads
  const { data: leads, isLoading: leadsLoading } = useQuery({
    queryKey: ["intelligence-leads", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_intelligence_leads")
        .select("*")
        .eq("case_id", caseId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  // Fetch research log
  const { data: researchLog, isLoading: researchLoading } = useQuery({
    queryKey: ["research-log", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_research_log")
        .select("*")
        .eq("case_id", caseId)
        .order("performed_at", { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  // Fetch monitoring schedule
  const { data: monitoringSchedule, isLoading: scheduleLoading } = useQuery({
    queryKey: ["monitoring-schedule", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_monitoring_schedules")
        .select("*")
        .eq("case_id", caseId)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  // Fetch alerts
  const { data: alerts, isLoading: alertsLoading, refetch: refetchAlerts } = useQuery({
    queryKey: ["debtor-alerts", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_alerts")
        .select("*")
        .eq("case_id", caseId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  const handleCourtSheriffLookup = async () => {
    if (!county || !state) {
      toast.error("Please enter county and state");
      return;
    }

    setLookupLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const response = await supabase.functions.invoke('lookup-court-sheriff', {
        body: { case_id: caseId, county, state }
      });

      if (response.error) throw response.error;

      toast.success("Court and Sheriff information lookup completed");
      
      // Refresh leads
      const { data } = await supabase
        .from('debtor_intelligence_leads')
        .select('*')
        .eq('case_id', caseId)
        .order('created_at', { ascending: false });

      // Update leads in UI (you'd need to add a state for this)
      console.log('Updated leads:', data);
      
    } catch (error: any) {
      console.error('Lookup error:', error);
      toast.error(error.message || "Failed to perform lookup");
    } finally {
      setLookupLoading(false);
    }
  };

  if (caseLoading) {
    return (
      <DashboardLayout userRole="admin">
        <div className="space-y-6">
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-96 w-full" />
        </div>
      </DashboardLayout>
    );
  }

  if (!caseData) {
    return (
      <DashboardLayout userRole="admin">
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Case Not Found
            </CardTitle>
            <CardDescription>
              The case you're looking for doesn't exist or you don't have access.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate("/admin")} variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => navigate(`/admin/case/${caseId}`)}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Case
              </Button>
            </div>
            <h1 className="text-3xl font-bold mt-2">Debtor Intelligence</h1>
            <p className="text-muted-foreground">
              Case #{caseData.case_number} - {caseData.debtor_name}
            </p>
          </div>
          <Button variant="outline" onClick={() => window.print()}>
            <FileText className="mr-2 h-4 w-4" />
            Generate Report
          </Button>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="profile">Profile Summary</TabsTrigger>
            <TabsTrigger value="leads">
              Intelligence Leads
              {leads && leads.length > 0 && (
                <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                  {leads.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="research">Research Tools</TabsTrigger>
            <TabsTrigger value="monitoring">
              Monitoring
              {alerts && alerts.filter(a => !a.read_at).length > 0 && (
                <span className="ml-2 rounded-full bg-destructive px-2 py-0.5 text-xs text-destructive-foreground">
                  {alerts.filter(a => !a.read_at).length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="actions">Quick Actions</TabsTrigger>
          </TabsList>

          {/* Tab 1: Profile Summary */}
          <TabsContent value="profile" className="space-y-4">
            <DebtorIntelligenceSummary 
              caseInfo={caseData}
              profileData={caseData.debtor_profiles?.[0]}
            />
          </TabsContent>

          {/* Tab 2: Intelligence Leads */}
          <TabsContent value="leads" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Intelligence Leads</CardTitle>
                <CardDescription>
                  All discovered leads from automated and manual research
                </CardDescription>
              </CardHeader>
              <CardContent>
                {leadsLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : leads && leads.length > 0 ? (
                  <div className="text-sm text-muted-foreground">
                    Coming soon: Intelligence leads table with filtering, sorting, and status management
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <p>No intelligence leads yet.</p>
                    <p className="text-sm mt-2">Run searches to discover leads</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab 3: Research Tools */}
          <TabsContent value="research" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>On-Demand Court/Sheriff Lookup</CardTitle>
                <CardDescription>
                  Quick lookup of court and sheriff information
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="county">County</Label>
                    <Input
                      id="county"
                      placeholder="e.g., Oakland"
                      value={county}
                      onChange={(e) => setCounty(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="state">State</Label>
                    <Input
                      id="state"
                      placeholder="e.g., MI"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                    />
                  </div>
                </div>
                <Button 
                  onClick={handleCourtSheriffLookup} 
                  disabled={lookupLoading || !county || !state}
                >
                  {lookupLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Searching...
                    </>
                  ) : (
                    <>
                      <Search className="mr-2 h-4 w-4" />
                      Lookup Court & Sheriff Info
                    </>
                  )}
                </Button>
                <p className="text-xs text-muted-foreground">
                  Results with confidence ≥85% will be automatically saved to Rolodex
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>OSINT Search Tools</CardTitle>
                <CardDescription>
                  Free automated searches using AI-powered intelligence gathering
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={async () => {
                      try {
                        toast.info("Starting employment search...");
                        const { data, error } = await supabase.functions.invoke('osint-employment-search', {
                          body: { case_id: caseId }
                        });
                        if (error) throw error;
                        toast.success(`Employment search complete! Found ${data.leads_found} leads.`);
                        // Refresh leads
                        window.location.reload();
                      } catch (error: any) {
                        toast.error(error.message || "Employment search failed");
                      }
                    }}
                  >
                    <Search className="mr-2 h-4 w-4" />
                    Run Employment Search
                  </Button>

                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={async () => {
                      try {
                        toast.info("Starting address search...");
                        const { data, error } = await supabase.functions.invoke('osint-address-search', {
                          body: { case_id: caseId }
                        });
                        if (error) throw error;
                        toast.success(`Address search complete! Found ${data.leads_found} leads.`);
                        window.location.reload();
                      } catch (error: any) {
                        toast.error(error.message || "Address search failed");
                      }
                    }}
                  >
                    <Search className="mr-2 h-4 w-4" />
                    Run Address Search
                  </Button>

                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={async () => {
                      try {
                        toast.info("Starting social media search...");
                        const { data, error } = await supabase.functions.invoke('osint-social-search', {
                          body: { case_id: caseId }
                        });
                        if (error) throw error;
                        toast.success(`Social media search complete! Found ${data.profiles_found} profiles.`);
                        window.location.reload();
                      } catch (error: any) {
                        toast.error(error.message || "Social search failed");
                      }
                    }}
                  >
                    <Search className="mr-2 h-4 w-4" />
                    Run Social Media Search
                  </Button>

                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={async () => {
                      try {
                        toast.info("Running intelligence cross-check analysis...");
                        const { data, error } = await supabase.functions.invoke('intelligence-analyzer', {
                          body: { case_id: caseId }
                        });
                        if (error) throw error;
                        toast.success(`Analysis complete! Processed ${data.analyzed} leads.`);
                        window.location.reload();
                      } catch (error: any) {
                        toast.error(error.message || "Analysis failed");
                      }
                    }}
                  >
                    <Search className="mr-2 h-4 w-4" />
                    Run Cross-Check Analysis
                  </Button>
                </div>

                <div className="pt-3 border-t">
                  <Label htmlFor="photo-upload">Analyze Photo</Label>
                  <Input
                    id="photo-upload"
                    type="file"
                    accept="image/*"
                    className="mt-2"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;

                      try {
                        toast.info("Analyzing photo...");
                        
                        // Convert to base64
                        const reader = new FileReader();
                        reader.onload = async () => {
                          const base64 = reader.result?.toString().split(',')[1];
                          
                          const { data, error } = await supabase.functions.invoke('osint-photo-analysis', {
                            body: { case_id: caseId, image_base64: base64 }
                          });
                          
                          if (error) throw error;
                          toast.success(`Photo analysis complete! Generated ${data.leads_generated} leads.`);
                          window.location.reload();
                        };
                        reader.readAsDataURL(file);
                      } catch (error: any) {
                        toast.error(error.message || "Photo analysis failed");
                      }
                    }}
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    Upload a photo to extract employment, location, or asset clues using AI vision
                  </p>
                </div>

                <ResearchCostsSummary caseId={caseId!} />
              </CardContent>
            </Card>

            {/* Bankruptcy Check Card */}
            <Card className="border-destructive/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-destructive" />
                  Bankruptcy Check
                </CardTitle>
                <CardDescription>
                  Check PACER for bankruptcy filings (requires manual lookup)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-full ${caseData?.has_bankruptcy_filing ? 'bg-destructive/10' : 'bg-green-100'}`}>
                    {caseData?.has_bankruptcy_filing ? (
                      <AlertCircle className="h-4 w-4 text-destructive" />
                    ) : (
                      <Search className="h-4 w-4 text-green-600" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium">
                      {caseData?.has_bankruptcy_filing ? 'Bankruptcy Filing Detected' : 'No Bankruptcy on File'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Last checked: {caseData?.updated_at ? new Date(caseData.updated_at).toLocaleDateString() : 'Never'}
                    </p>
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      window.open('https://www.pacer.gov/', '_blank');
                    }}
                  >
                    Open PACER
                  </Button>
                  <Button
                    variant={caseData?.has_bankruptcy_filing ? "outline" : "destructive"}
                    size="sm"
                    onClick={async () => {
                      const newStatus = !caseData?.has_bankruptcy_filing;
                      const { error } = await supabase
                        .from('cases')
                        .update({ has_bankruptcy_filing: newStatus })
                        .eq('id', caseId);
                      
                      if (error) {
                        toast.error('Failed to update bankruptcy status');
                      } else {
                        toast.success(newStatus ? 'Marked as having bankruptcy filing' : 'Cleared bankruptcy flag');
                        window.location.reload();
                      }
                    }}
                  >
                    {caseData?.has_bankruptcy_filing ? 'Clear Bankruptcy Flag' : 'Mark Bankruptcy Found'}
                  </Button>
                </div>
                
                <p className="text-xs text-muted-foreground">
                  <strong>Tip:</strong> Search PACER using debtor's name and SSN last 4. TLO/Accurint reports also include bankruptcy records.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Manual Entry Forms</CardTitle>
                <CardDescription>
                  Enter results from paid skiptracing services
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Dialog open={tloDialogOpen} onOpenChange={setTloDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="w-full justify-start">
                      Enter Accurint Results
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Enter Accurint Results</DialogTitle>
                    </DialogHeader>
                    <ManualAccurintEntryForm
                      caseId={caseId!}
                      onSuccess={() => {
                        setTloDialogOpen(false);
                        window.location.reload();
                      }}
                    />
                  </DialogContent>
                </Dialog>

                <Dialog open={workNumberDialogOpen} onOpenChange={setWorkNumberDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="w-full justify-start">
                      Enter Work Number / Thomas & Company Results
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Enter Work Number / Thomas & Company Results</DialogTitle>
                    </DialogHeader>
                    <ManualWorkNumberEntryForm
                      caseId={caseId!}
                      onSuccess={() => {
                        setWorkNumberDialogOpen(false);
                        window.location.reload();
                      }}
                    />
                  </DialogContent>
                </Dialog>

                <div className="text-xs text-muted-foreground pt-2">
                  <strong>Services:</strong> TLO ($5-10 cost → $15-25 bill) | Accurint ($5-10 cost → $15-25 bill) | Work Number ($40-80 cost → $75-150 bill, debtor) | Thomas & Company ($40-80 cost → $75-150 bill, debtor)
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab 5: Monitoring */}
          <TabsContent value="monitoring" className="space-y-4">
            {scheduleLoading ? (
              <Card>
                <CardContent className="py-8">
                  <div className="flex items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                </CardContent>
              </Card>
            ) : monitoringSchedule ? (
              <>
                <MonitoringTimeline
                  schedule={monitoringSchedule}
                  onRunCheckNow={async () => {
                    try {
                      toast.info("Starting immediate recheck...");
                      
                      await Promise.all([
                        supabase.functions.invoke('osint-employment-search', {
                          body: { case_id: caseId }
                        }),
                        supabase.functions.invoke('osint-address-search', {
                          body: { case_id: caseId }
                        }),
                        supabase.functions.invoke('osint-social-search', {
                          body: { case_id: caseId }
                        }),
                      ]);

                      toast.success("Recheck complete! Check the Intelligence Leads tab for new findings.");
                      window.location.reload();
                    } catch (error: any) {
                      toast.error(error.message || "Recheck failed");
                    }
                  }}
                  onPause={async () => {
                    try {
                      await supabase
                        .from('debtor_monitoring_schedules')
                        .update({ status: 'paused' })
                        .eq('id', monitoringSchedule.id);
                      toast.success("Monitoring paused");
                      window.location.reload();
                    } catch (error: any) {
                      toast.error(error.message || "Failed to pause");
                    }
                  }}
                  onResume={async () => {
                    try {
                      await supabase
                        .from('debtor_monitoring_schedules')
                        .update({ status: 'active' })
                        .eq('id', monitoringSchedule.id);
                      toast.success("Monitoring resumed");
                      window.location.reload();
                    } catch (error: any) {
                      toast.error(error.message || "Failed to resume");
                    }
                  }}
                  onMarkRecovered={async () => {
                    try {
                      await supabase
                        .from('debtor_monitoring_schedules')
                        .update({ status: 'recovered' })
                        .eq('id', monitoringSchedule.id);
                      toast.success("Case marked as recovered - monitoring stopped");
                      window.location.reload();
                    } catch (error: any) {
                      toast.error(error.message || "Failed to mark as recovered");
                    }
                  }}
                />

                <MonitoringAlerts
                  alerts={alerts || []}
                  onMarkRead={async (alertId) => {
                    try {
                      await supabase
                        .from('debtor_alerts')
                        .update({ read_at: new Date().toISOString() })
                        .eq('id', alertId);
                      refetchAlerts();
                      toast.success("Alert marked as read");
                    } catch (error: any) {
                      toast.error(error.message || "Failed to mark alert");
                    }
                  }}
                  onViewLead={(leadId) => {
                    // Switch to leads tab and highlight the lead
                    toast.info("Lead highlighted in Intelligence Leads tab");
                    // Could implement scrolling to specific lead here
                  }}
                />
              </>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle>Start Monitoring</CardTitle>
                  <CardDescription>
                    Enable automated monitoring to track changes in debtor information
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    onClick={async () => {
                      try {
                        const now = new Date();
                        const { error } = await supabase
                          .from('debtor_monitoring_schedules')
                          .insert({
                            case_id: caseId,
                            status: 'active',
                            next_employment_check: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                            next_address_check: new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000).toISOString(),
                            next_social_check: new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000).toISOString(),
                          });

                        if (error) throw error;
                        toast.success("Monitoring enabled!");
                        window.location.reload();
                      } catch (error: any) {
                        toast.error(error.message || "Failed to enable monitoring");
                      }
                    }}
                  >
                    Enable Automated Monitoring
                  </Button>
                  <p className="text-sm text-muted-foreground mt-3">
                    This will schedule automatic OSINT checks every 30-90 days to detect new employment, addresses, and social media activity.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Tab 6: Quick Actions */}
          <TabsContent value="actions" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Quick Enforcement Actions</CardTitle>
                <CardDescription>
                  Select an enforcement path based on discovered intelligence
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Wage Garnishment */}
                  <div className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 rounded-lg bg-blue-100">
                        <Search className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold">Wage Garnishment</h3>
                        <p className="text-xs text-muted-foreground">Garnish debtor's wages</p>
                      </div>
                    </div>
                    <Button 
                      className="w-full" 
                      size="sm"
                      onClick={() => {
                        toast.info("Navigating to wage garnishment workflow...");
                        navigate(`/admin/enforcement/${caseId}/wage-garnishment`);
                      }}
                    >
                      Start Wage Garnishment
                    </Button>
                  </div>

                  {/* Bank Levy */}
                  <div className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 rounded-lg bg-green-100">
                        <Search className="h-5 w-5 text-green-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold">Bank Levy</h3>
                        <p className="text-xs text-muted-foreground">Freeze bank accounts</p>
                      </div>
                    </div>
                    <Button 
                      className="w-full" 
                      size="sm"
                      onClick={() => {
                        toast.info("Navigating to bank levy workflow...");
                        navigate(`/admin/enforcement/${caseId}/bank-levy`);
                      }}
                    >
                      Start Bank Levy
                    </Button>
                  </div>

                  {/* Property Lien */}
                  <div className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 rounded-lg bg-purple-100">
                        <Search className="h-5 w-5 text-purple-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold">Property Lien</h3>
                        <p className="text-xs text-muted-foreground">Record judgment lien</p>
                      </div>
                    </div>
                    <Button 
                      className="w-full" 
                      size="sm"
                      onClick={() => {
                        toast.info("Navigating to property lien workflow...");
                        navigate(`/admin/enforcement/${caseId}/property-lien`);
                      }}
                    >
                      Start Property Lien
                    </Button>
                  </div>

                  {/* Discovery */}
                  <div className="p-4 border rounded-lg hover:shadow-md transition-shadow border-primary/50 bg-primary/5">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 rounded-lg bg-orange-100">
                        <FileText className="h-5 w-5 text-orange-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold">Post-Judgment Discovery</h3>
                        <p className="text-xs text-muted-foreground">Interrogatories, debtor exams</p>
                      </div>
                    </div>
                    <Button 
                      className="w-full" 
                      size="sm"
                      variant="default"
                      onClick={() => navigate(`/admin/discovery/${caseId}`)}
                    >
                      Open Discovery Dashboard
                    </Button>
                  </div>

                  {/* Service Status */}
                  <div className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 rounded-lg bg-yellow-100">
                        <FileText className="h-5 w-5 text-yellow-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold">Service Tracking</h3>
                        <p className="text-xs text-muted-foreground">Track process service</p>
                      </div>
                    </div>
                    <Button 
                      className="w-full" 
                      size="sm"
                      onClick={() => navigate(`/admin/service-status`)}
                    >
                      View Service Status
                    </Button>
                  </div>

                  {/* Generate Report */}
                  <div className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 rounded-lg bg-gray-100">
                        <FileText className="h-5 w-5 text-gray-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold">Intelligence Report</h3>
                        <p className="text-xs text-muted-foreground">Generate summary report</p>
                      </div>
                    </div>
                    <Button 
                      className="w-full" 
                      size="sm"
                      variant="outline"
                      onClick={() => window.print()}
                    >
                      Generate Report
                    </Button>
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
