import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { toast } from "sonner";
import { CheckCircle2, XCircle, Eye, EyeOff, Key, Info, Zap, TestTube, ChevronDown, BarChart3, Clock } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { format } from "date-fns";
import { APIUsageCard } from "@/components/admin/APIUsageCard";

interface APIConfig {
  name: string;
  key: string;
  description: string;
  setup_url: string;
  is_required: boolean;
  cost_info: string;
  category: 'tier1' | 'tier2' | 'payment' | 'future';
}

// Tier 1 OSINT (Free/Low Cost)
const TIER1_CONFIGS: APIConfig[] = [
  {
    name: "Google PSE - API Key",
    key: "GOOGLE_PSE_API_KEY",
    description: "API key for Google Custom Search. Powers all OSINT searches.",
    setup_url: "https://developers.google.com/custom-search/v1/overview",
    is_required: true,
    cost_info: "FREE (100/day) → $5/1K",
    category: 'tier1'
  },
  {
    name: "Google PSE - Engine ID",
    key: "GOOGLE_PSE_ENGINE_ID",
    description: "Custom Search Engine ID (cx parameter).",
    setup_url: "https://programmablesearchengine.google.com/",
    is_required: true,
    cost_info: "FREE",
    category: 'tier1'
  },
  {
    name: "USPS WebTools User ID",
    key: "USPS_WEBTOOLS_USER_ID",
    description: "Free USPS WebTools registration for address validation and NCOA lookups.",
    setup_url: "https://www.usps.com/business/web-tools-apis/",
    is_required: true,
    cost_info: "FREE",
    category: 'tier1'
  },
  {
    name: "SerpAPI Key",
    key: "SERP_API_KEY",
    description: "Alternative search API for enhanced results. Used when Google PSE quota exceeded.",
    setup_url: "https://serpapi.com/",
    is_required: false,
    cost_info: "$50/5K searches",
    category: 'tier1'
  },
];

// Tier 2 Skip-Trace
const TIER2_CONFIGS: APIConfig[] = [
  {
    name: "Tracers.com - API Key",
    key: "TRACERS_API_KEY",
    description: "Tracers.com API for comprehensive skip-tracing.",
    setup_url: "https://www.tracersinfo.com/api/",
    is_required: false,
    cost_info: "$0.50-$3/search",
    category: 'tier2'
  },
  {
    name: "Tracers.com - Client ID",
    key: "TRACERS_CLIENT_ID",
    description: "Your Tracers.com Client ID (required with API Key).",
    setup_url: "https://www.tracersinfo.com/api/",
    is_required: false,
    cost_info: "With API Key",
    category: 'tier2'
  }
];

// Payment Processing
const PAYMENT_CONFIGS: APIConfig[] = [
  {
    name: "Stripe - Publishable Key",
    key: "STRIPE_PUBLISHABLE_KEY",
    description: "Stripe publishable key for frontend card processing.",
    setup_url: "https://dashboard.stripe.com/apikeys",
    is_required: false,
    cost_info: "2.9% + $0.30/txn",
    category: 'payment'
  },
  {
    name: "Stripe - Secret Key",
    key: "STRIPE_SECRET_KEY",
    description: "Stripe secret key for backend payment processing.",
    setup_url: "https://dashboard.stripe.com/apikeys",
    is_required: false,
    cost_info: "Required for payments",
    category: 'payment'
  }
];

// Future/Optional Services
const FUTURE_CONFIGS: APIConfig[] = [
  {
    name: "Google Places API",
    key: "GOOGLE_PLACES_API_KEY",
    description: "For employer address and contact verification.",
    setup_url: "https://developers.google.com/maps/documentation/places/web-service/get-api-key",
    is_required: false,
    cost_info: "$200/mo FREE credit",
    category: 'future'
  },
  {
    name: "PimEyes API Key",
    key: "PIMEYES_API_KEY",
    description: "Facial recognition web search - finds online photos matching debtor's face across the internet.",
    setup_url: "https://pimeyes.com/en/api",
    is_required: false,
    cost_info: "$89/mo",
    category: 'future'
  },
  {
    name: "Amazon Rekognition Access Key",
    key: "AWS_REKOGNITION_ACCESS_KEY",
    description: "AWS facial analysis - compare and verify faces in uploaded debtor photos for identity confirmation.",
    setup_url: "https://console.aws.amazon.com/rekognition/",
    is_required: false,
    cost_info: "$1/1K images",
    category: 'future'
  },
  {
    name: "Amazon Rekognition Secret Key",
    key: "AWS_REKOGNITION_SECRET_KEY",
    description: "AWS Secret Access Key for Rekognition.",
    setup_url: "https://console.aws.amazon.com/rekognition/",
    is_required: false,
    cost_info: "With Access Key",
    category: 'future'
  },
  {
    name: "OpenAI API Key",
    key: "OPENAI_API_KEY",
    description: "For AI-powered document generation in enforcement. (Future use)",
    setup_url: "https://platform.openai.com/api-keys",
    is_required: false,
    cost_info: "Pay-per-use",
    category: 'future'
  }
];

interface SecretStatus {
  configured: boolean;
  lastUpdated: string | null;
}

interface TracersSettings {
  enabled: boolean;
  environment: string;
  baseUrl: string;
}

export default function APISettings() {
  const queryClient = useQueryClient();
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const [editingKeys, setEditingKeys] = useState<Record<string, string>>({});
  const [futureExpanded, setFutureExpanded] = useState(false);
  
  // Tracers-specific settings
  const [tracersEnabled, setTracersEnabled] = useState(false);
  const [tracersEnvironment, setTracersEnvironment] = useState<'sandbox' | 'production'>('sandbox');
  const [tracersBaseUrl, setTracersBaseUrl] = useState('https://api.tracers.com');

  // Fetch existing secrets status from edge function
  const { data: secretsData, isLoading: secretsLoading } = useQuery({
    queryKey: ["api-secrets-status"],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('get-api-secrets-status', {
        body: {}
      });
      if (error) throw error;
      return data as { 
        status: Record<string, SecretStatus>; 
        tracersSettings: TracersSettings;
        configuredCount: number;
      };
    },
    refetchOnWindowFocus: false,
  });

  // Update Tracers settings from fetched data
  useEffect(() => {
    if (secretsData?.tracersSettings) {
      setTracersEnabled(secretsData.tracersSettings.enabled);
      setTracersEnvironment(secretsData.tracersSettings.environment as 'sandbox' | 'production');
      setTracersBaseUrl(secretsData.tracersSettings.baseUrl);
    }
  }, [secretsData]);

  const secretsStatus = secretsData?.status || {};

  const updateSecretMutation = useMutation({
    mutationFn: async ({ key, value }: { key: string; value: string }) => {
      const { data, error } = await supabase.functions.invoke('update-api-secret', {
        body: { key, value }
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api-secrets-status"] });
      toast.success("API key saved successfully");
      setEditingKeys({});
    },
    onError: (error: Error) => {
      toast.error(`Failed to save API key: ${error.message}`);
    }
  });

  const handleSaveKey = (configKey: string) => {
    const value = editingKeys[configKey];
    if (!value || value.trim() === '') {
      toast.error("Please enter an API key");
      return;
    }
    updateSecretMutation.mutate({ key: configKey, value });
  };

  const toggleShowKey = (configKey: string) => {
    setShowKeys(prev => ({ ...prev, [configKey]: !prev[configKey] }));
  };

  const handleInputChange = (configKey: string, value: string) => {
    setEditingKeys(prev => ({ ...prev, [configKey]: value }));
  };

  // Save Tracers configuration
  const saveTracersConfigMutation = useMutation({
    mutationFn: async () => {
      const promises = [
        supabase.functions.invoke('update-api-secret', {
          body: { key: 'TRACERS_ENABLED', value: tracersEnabled ? 'true' : 'false' }
        }),
        supabase.functions.invoke('update-api-secret', {
          body: { key: 'TRACERS_ENVIRONMENT', value: tracersEnvironment }
        }),
        supabase.functions.invoke('update-api-secret', {
          body: { key: 'TRACERS_BASE_URL', value: tracersBaseUrl }
        }),
      ];
      const results = await Promise.all(promises);
      const errors = results.filter(r => r.error);
      if (errors.length > 0) throw new Error('Failed to save some settings');
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api-secrets-status"] });
      toast.success("Tracers configuration saved");
    },
    onError: (error: Error) => {
      toast.error(`Failed to save config: ${error.message}`);
    }
  });

  const testGooglePSEMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('test-google-pse', {
        body: {}
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      if (data.success) {
        toast.success(`✓ Google PSE working! Found ${data.resultCount} results.`);
      } else {
        toast.error(`✗ Test Failed: ${data.error}`);
      }
    },
    onError: (error: Error) => {
      toast.error(`Test failed: ${error.message}`);
    }
  });

  const testTracersMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('run-tracers-search', {
        body: {
          caseId: '00000000-0000-0000-0000-000000000000',
          searchType: 'FULL_PROFILE',
          firstName: 'Test',
          lastName: 'User',
          state: 'MI',
        }
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      if (data.success) {
        toast.success(`✓ Tracers API working! Mode: ${data.mode}`);
      } else {
        toast.error(`✗ Test Failed: ${data.error}`);
      }
    },
    onError: (error: Error) => {
      toast.error(`Test failed: ${error.message}`);
    }
  });

  const renderAPICard = (config: APIConfig, compact = false) => {
    const status = secretsStatus[config.key];
    const isConfigured = status?.configured || false;
    const lastUpdated = status?.lastUpdated;
    const isEditing = editingKeys[config.key] !== undefined;

    return (
      <div key={config.key} className={compact ? "p-4 border rounded-lg space-y-3" : ""}>
        {!compact && (
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium">{config.name}</span>
                {config.is_required && (
                  <Badge variant="destructive" className="text-xs">Required</Badge>
                )}
                <Badge variant="outline" className="text-xs">{config.cost_info}</Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-1">{config.description}</p>
            </div>
            {isConfigured ? (
              <div className="flex flex-col items-end gap-1">
                <Badge variant="default" className="flex items-center gap-1 bg-green-600">
                  <CheckCircle2 className="h-3 w-3" />
                  Connected
                </Badge>
                {lastUpdated && (
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {format(new Date(lastUpdated), 'MMM d, yyyy')}
                  </span>
                )}
              </div>
            ) : (
              <Badge variant="secondary" className="flex items-center gap-1">
                <XCircle className="h-3 w-3" />
                Not Set
              </Badge>
            )}
          </div>
        )}

        {compact && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-medium text-sm">{config.name}</span>
              <Badge variant="outline" className="text-xs">{config.cost_info}</Badge>
            </div>
            {isConfigured ? (
              <Badge variant="default" className="text-xs bg-green-600">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Set
              </Badge>
            ) : (
              <Badge variant="secondary" className="text-xs">
                <XCircle className="h-3 w-3 mr-1" />
                Not Set
              </Badge>
            )}
          </div>
        )}

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Input
              type={showKeys[config.key] ? "text" : "password"}
              placeholder={isConfigured ? "••••••••" : "Enter API key"}
              value={editingKeys[config.key] || ""}
              onChange={(e) => handleInputChange(config.key, e.target.value)}
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => toggleShowKey(config.key)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showKeys[config.key] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <Button
            onClick={() => handleSaveKey(config.key)}
            disabled={!isEditing || updateSecretMutation.isPending}
            size="sm"
          >
            {updateSecretMutation.isPending ? "..." : isConfigured ? "Update" : "Save"}
          </Button>
        </div>

        {!compact && (
          <a
            href={config.setup_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-primary hover:underline"
          >
            Get API Key →
          </a>
        )}
      </div>
    );
  };

  // Calculate configured count by category
  const tier1Configured = TIER1_CONFIGS.filter(c => secretsStatus[c.key]?.configured).length;
  const tier2Configured = TIER2_CONFIGS.filter(c => secretsStatus[c.key]?.configured).length;
  const paymentConfigured = PAYMENT_CONFIGS.filter(c => secretsStatus[c.key]?.configured).length;

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">API Settings</h1>
          <p className="text-muted-foreground mt-2">
            Configure external API keys for debtor intelligence and research automation
          </p>
        </div>

        {/* Status Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full ${tier1Configured >= 2 ? 'bg-green-100 text-green-600' : 'bg-amber-100 text-amber-600'}`}>
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Tier 1 OSINT</p>
                <p className="text-lg font-semibold">{tier1Configured}/{TIER1_CONFIGS.length}</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full ${tier2Configured >= 1 ? 'bg-green-100 text-green-600' : 'bg-muted'}`}>
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Tier 2 Skip-Trace</p>
                <p className="text-lg font-semibold">{tier2Configured}/{TIER2_CONFIGS.length}</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full ${paymentConfigured >= 1 ? 'bg-green-100 text-green-600' : 'bg-muted'}`}>
                <Key className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Payments</p>
                <p className="text-lg font-semibold">{paymentConfigured}/{PAYMENT_CONFIGS.length}</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-muted">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Configured</p>
                <p className="text-lg font-semibold">{secretsData?.configuredCount || 0}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Important Notice */}
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            <strong>Security:</strong> API keys are encrypted and stored securely. They are only used by backend functions and never exposed to the client.
          </AlertDescription>
        </Alert>

        {/* Tier 1 OSINT - Required for basic functionality */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <span className="text-lg">Tier 1 OSINT</span>
                  <Badge variant="outline" className="bg-green-50 text-green-700">Free / Low Cost</Badge>
                </CardTitle>
                <CardDescription>Required for basic debtor intelligence searches</CardDescription>
              </div>
              <Button
                onClick={() => testGooglePSEMutation.mutate()}
                disabled={testGooglePSEMutation.isPending}
                variant="outline"
                size="sm"
              >
                <TestTube className="h-4 w-4 mr-2" />
                {testGooglePSEMutation.isPending ? "Testing..." : "Test Google PSE"}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {TIER1_CONFIGS.map(config => renderAPICard(config))}
          </CardContent>
        </Card>

        {/* Tier 2 Skip-Trace - Tracers.com */}
        <Card className="border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-amber-600" />
                  <CardTitle className="text-lg">Tier 2: Tracers.com Integration</CardTitle>
                  <Badge variant="outline" className="text-xs bg-amber-100 text-amber-800">Skip-Trace</Badge>
                </div>
                <CardDescription className="mt-2">
                  Comprehensive skip-tracing: addresses, phones, emails, employment, vehicles, bankruptcy, relatives, property.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="tracers-enabled" className="text-sm">Enabled</Label>
                <Switch
                  id="tracers-enabled"
                  checked={tracersEnabled}
                  onCheckedChange={setTracersEnabled}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Environment Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Environment</Label>
                <Select value={tracersEnvironment} onValueChange={(v) => setTracersEnvironment(v as 'sandbox' | 'production')}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select environment" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sandbox">
                      <div className="flex items-center gap-2">
                        <TestTube className="h-4 w-4 text-blue-500" />
                        Sandbox (Test Mode)
                      </div>
                    </SelectItem>
                    <SelectItem value="production">
                      <div className="flex items-center gap-2">
                        <Zap className="h-4 w-4 text-green-500" />
                        Production (Live)
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Sandbox returns mock data without API charges.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="tracers-base-url">Base URL</Label>
                <Input
                  id="tracers-base-url"
                  value={tracersBaseUrl}
                  onChange={(e) => setTracersBaseUrl(e.target.value)}
                  placeholder="https://api.tracers.com"
                />
              </div>
            </div>

            {/* API Credentials */}
            {TIER2_CONFIGS.map((config) => {
              const status = secretsStatus[config.key];
              const isConfigured = status?.configured || false;
              const isEditing = editingKeys[config.key] !== undefined;
              return (
                <div key={config.key} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="flex items-center gap-2">
                      <Key className="h-4 w-4" />
                      {config.name.replace('Tracers.com - ', '')}
                    </Label>
                    {isConfigured && (
                      <Badge variant="default" className="text-xs bg-green-600">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        Set
                      </Badge>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Input
                        type={showKeys[config.key] ? "text" : "password"}
                        placeholder={isConfigured ? "••••••••" : `Enter ${config.name.replace('Tracers.com - ', '')}`}
                        value={editingKeys[config.key] || ""}
                        onChange={(e) => handleInputChange(config.key, e.target.value)}
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => toggleShowKey(config.key)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showKeys[config.key] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <Button
                      onClick={() => handleSaveKey(config.key)}
                      disabled={!isEditing || updateSecretMutation.isPending}
                    >
                      {updateSecretMutation.isPending ? "..." : "Save"}
                    </Button>
                  </div>
                </div>
              );
            })}

            <Separator />
            <div className="flex flex-wrap gap-3">
              <Button 
                onClick={() => saveTracersConfigMutation.mutate()}
                disabled={saveTracersConfigMutation.isPending}
                variant="default"
              >
                {saveTracersConfigMutation.isPending ? "Saving..." : "Save Tracers Config"}
              </Button>
              <Button 
                onClick={() => testTracersMutation.mutate()}
                disabled={testTracersMutation.isPending || !tracersEnabled}
                variant="outline"
              >
                <TestTube className="h-4 w-4 mr-2" />
                {testTracersMutation.isPending ? "Testing..." : "Test Connection"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Payment Processing */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Payment Processing</CardTitle>
            <CardDescription>Stripe integration for debtor payments and client payouts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {PAYMENT_CONFIGS.map(config => renderAPICard(config))}
          </CardContent>
        </Card>

        {/* Future/Optional Services - Collapsible */}
        <Collapsible open={futureExpanded} onOpenChange={setFutureExpanded}>
          <Card>
            <CollapsibleTrigger asChild>
              <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      Future & Optional Services
                      <Badge variant="secondary" className="text-xs">Coming Soon</Badge>
                    </CardTitle>
                    <CardDescription>Additional APIs for enhanced functionality</CardDescription>
                  </div>
                  <ChevronDown className={`h-5 w-5 transition-transform ${futureExpanded ? 'rotate-180' : ''}`} />
                </div>
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground mb-4">
                  These services are optional and planned for future features. Photo analysis currently uses Lovable AI (no key needed).
                </p>
                <div className="grid gap-4">
                  {FUTURE_CONFIGS.map(config => renderAPICard(config, true))}
                </div>
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>

        {/* Manual Entry Services - Updated */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Manual Entry Services</CardTitle>
            <CardDescription>Premium skip-trace services without API - results entered manually</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {['Accurint (LexisNexis)', 'The Work Number'].map(service => (
                <div key={service} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <span className="font-medium text-sm">{service}</span>
                  <Badge variant="outline">Manual Entry</Badge>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              Results from these services are entered through structured forms in Debtor Intelligence. Cost tracking is automatic.
            </p>
          </CardContent>
        </Card>

        {/* API Usage Tracking */}
        <APIUsageCard />
      </div>
    </DashboardLayout>
  );
}
