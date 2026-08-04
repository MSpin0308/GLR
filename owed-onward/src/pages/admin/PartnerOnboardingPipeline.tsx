import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { 
  Award, RefreshCw, Search, Building2, Eye, FileText, Stamp, CheckCircle, PlayCircle
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

interface PartnerPipelineCase {
  id: string;
  case_number: string;
  debtor_name: string;
  original_judgment_amount: number;
  judgment_state: string;
  status: string;
  submitted_at: string;
  organization: {
    id: string;
    name: string;
    partner_type: string;
    is_partner: boolean;
  };
}

const PIPELINE_STAGES = [
  { 
    key: 'acknowledgment', 
    label: 'Acknowledgment Sent', 
    icon: FileText,
    statuses: ['contract_signed', 'acknowledgment_pending'] 
  },
  { 
    key: 'notarization', 
    label: 'Notarization Review', 
    icon: Stamp,
    statuses: ['awaiting_notarization', 'notarization_uploaded', 'awaiting_mailed_notarization'] 
  },
  { 
    key: 'activation', 
    label: 'Ready to Activate', 
    icon: CheckCircle,
    statuses: ['pending_activation'] 
  },
];

export default function PartnerOnboardingPipeline() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [cases, setCases] = useState<PartnerPipelineCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  useEffect(() => {
    fetchPartnerCases();
  }, []);

  const fetchPartnerCases = async () => {
    setLoading(true);
    try {
      // Get all statuses from pipeline stages
      const allStatuses = [
        'contract_signed', 
        'acknowledgment_pending',
        'awaiting_notarization', 
        'notarization_uploaded', 
        'awaiting_mailed_notarization'
      ] as const;
      
      const { data, error } = await supabase
        .from("cases")
        .select(`
          id,
          case_number,
          debtor_name,
          original_judgment_amount,
          judgment_state,
          status,
          submitted_at,
          organizations!cases_organization_id_fkey(
            id,
            name,
            partner_type,
            is_partner
          )
        `)
        .in("status", allStatuses)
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
      console.error("Error fetching partner pipeline cases:", error);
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

  const getStatusBadge = (status: string) => {
    const statusLabels: Record<string, { label: string; className: string }> = {
      'contract_signed': { label: 'Contract Signed', className: 'bg-blue-600' },
      'acknowledgment_pending': { label: 'Acknowledgment Pending', className: 'bg-yellow-600' },
      'awaiting_notarization': { label: 'Awaiting Notarization', className: 'bg-orange-600' },
      'notarization_uploaded': { label: 'Notarization Uploaded', className: 'bg-purple-600' },
      'awaiting_mailed_notarization': { label: 'Awaiting Mailed', className: 'bg-orange-600' },
      'pending_activation': { label: 'Ready to Activate', className: 'bg-green-600' },
    };
    
    const config = statusLabels[status] || { label: status.replace(/_/g, ' '), className: 'bg-muted' };
    return <Badge className={config.className}>{config.label}</Badge>;
  };

  const filterCases = (casesToFilter: PartnerPipelineCase[]) => {
    return casesToFilter.filter(c => {
      const matchesSearch = !searchQuery ||
        c.case_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.debtor_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.organization?.name || "Unknown".toLowerCase().includes(searchQuery.toLowerCase());
      
      if (activeTab === "all") return matchesSearch;
      
      const stage = PIPELINE_STAGES.find(s => s.key === activeTab);
      return matchesSearch && stage?.statuses.includes(c.status);
    });
  };

  const getCounts = () => {
    return {
      all: cases.length,
      acknowledgment: cases.filter(c => PIPELINE_STAGES[0].statuses.includes(c.status)).length,
      notarization: cases.filter(c => PIPELINE_STAGES[1].statuses.includes(c.status)).length,
      activation: cases.filter(c => PIPELINE_STAGES[2].statuses.includes(c.status)).length,
    };
  };

  const counts = getCounts();
  const filteredCases = filterCases(cases);

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Partner Onboarding Pipeline</h1>
            <p className="text-muted-foreground">Track partner case progress through onboarding stages</p>
          </div>
          <Button variant="outline" onClick={fetchPartnerCases} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <PlayCircle className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-2xl font-bold">{counts.all}</p>
                  <p className="text-xs text-muted-foreground">Total in Pipeline</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="text-2xl font-bold">{counts.acknowledgment}</p>
                  <p className="text-xs text-muted-foreground">Acknowledgment</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <Stamp className="h-5 w-5 text-orange-600" />
                <div>
                  <p className="text-2xl font-bold">{counts.notarization}</p>
                  <p className="text-xs text-muted-foreground">Notarization</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <div>
                  <p className="text-2xl font-bold">{counts.activation}</p>
                  <p className="text-xs text-muted-foreground">Ready to Activate</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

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

        {/* Pipeline Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="all" className="gap-2">
              <Award className="h-4 w-4" />
              All ({counts.all})
            </TabsTrigger>
            <TabsTrigger value="acknowledgment" className="gap-2">
              <FileText className="h-4 w-4" />
              Acknowledgment ({counts.acknowledgment})
            </TabsTrigger>
            <TabsTrigger value="notarization" className="gap-2">
              <Stamp className="h-4 w-4" />
              Notarization ({counts.notarization})
            </TabsTrigger>
            <TabsTrigger value="activation" className="gap-2">
              <CheckCircle className="h-4 w-4" />
              Activation ({counts.activation})
            </TabsTrigger>
          </TabsList>

          {["all", "acknowledgment", "notarization", "activation"].map((tab) => (
            <TabsContent key={tab} value={tab}>
              <Card>
                <CardHeader>
                  <CardTitle>Partner Cases ({filteredCases.length})</CardTitle>
                  <CardDescription>
                    {tab === 'all' ? 'All partner cases in onboarding pipeline' : 
                     tab === 'acknowledgment' ? 'Cases pending acknowledgment generation or signing' :
                     tab === 'notarization' ? 'Cases awaiting notarization' :
                     'Cases ready for activation'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="text-center py-8 text-muted-foreground">Loading...</div>
                  ) : filteredCases.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Award className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No partner cases in this stage</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredCases.map((caseItem) => (
                        <Card key={caseItem.id} className="border-l-4 border-l-primary">
                          <CardContent className="pt-4">
                            <div className="flex justify-between items-start gap-4">
                              <div className="flex-1 space-y-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-sm">{caseItem.case_number}</span>
                                  {getStatusBadge(caseItem.status)}
                                </div>
                                <div className="flex items-center gap-4">
                                  <div className="flex items-center gap-2">
                                    <Building2 className="h-4 w-4 text-muted-foreground" />
                                    <span className="font-medium">{caseItem.organization?.name || "Unknown"}</span>
                                    {getPartnerTypeBadge(caseItem.organization?.partner_type)}
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                  <div>
                                    <span className="text-muted-foreground">Debtor:</span>{' '}
                                    <span className="font-medium">{caseItem.debtor_name}</span>
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">Amount:</span>{' '}
                                    <span className="font-semibold">${caseItem.original_judgment_amount.toLocaleString()}</span>
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">State:</span>{' '}
                                    <Badge variant="outline">{caseItem.judgment_state}</Badge>
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">Submitted:</span>{' '}
                                    {formatDistanceToNow(new Date(caseItem.submitted_at), { addSuffix: true })}
                                  </div>
                                </div>
                              </div>
                              <Button 
                                size="sm"
                                onClick={() => navigate(`/admin/cases/${caseItem.id}`)}
                              >
                                <Eye className="h-3 w-3 mr-1" /> View
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
