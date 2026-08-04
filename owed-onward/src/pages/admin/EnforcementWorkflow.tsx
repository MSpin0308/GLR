import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Database } from "@/integrations/supabase/types";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { 
  ArrowLeft, FileText, AlertCircle, CheckCircle2, Clock, Loader2, 
  Building2, Landmark, Home, Car, Download, FileDown, Printer,
  ChevronRight, Upload, ExternalLink, Lightbulb, DollarSign, ListChecks
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { RolodexAutocomplete } from "@/components/rolodex/RolodexAutocomplete";
import { CostPromptDialog } from "@/components/admin/CostPromptDialog";
import { WorkflowTracker } from "@/components/enforcement/WorkflowTracker";

type DocumentType = Database["public"]["Enums"]["document_type"];

// Document types mapped to each enforcement action - cast to bypass stale types
const enforcementDocTypes: Record<string, string[]> = {
  "wage-garnishment": ["writ_garnishment", "employer_disclosure", "notification_letter", "proof_of_service"],
  "bank-levy": ["bank_levy_notice", "writ_of_execution", "notification_letter", "proof_of_service"],
  "property-lien": ["abstract_judgment", "notification_letter"],
  "vehicle-seizure": ["writ_of_execution", "sheriff_instructions", "proof_of_service"],
};

const workflowConfig = {
  "wage-garnishment": {
    title: "Wage Garnishment",
    description: "Garnish debtor's wages from employer",
    icon: Building2,
    color: "text-blue-600 bg-blue-100",
    actionType: "wage_garnishment",
    docTypes: enforcementDocTypes["wage-garnishment"],
    steps: [
      { id: 1, name: "Enter Details", description: "Enter employer information" },
      { id: 2, name: "Generate Documents", description: "Generate writ and instructions" },
      { id: 3, name: "File with Court", description: "Submit filing and pay fees" },
      { id: 4, name: "Serve Employer", description: "Process server delivers documents" },
      { id: 5, name: "Track Payments", description: "Monitor garnishment payments" },
    ]
  },
  "bank-levy": {
    title: "Bank Levy",
    description: "Freeze and levy bank account funds",
    icon: Landmark,
    color: "text-green-600 bg-green-100",
    actionType: "bank_levy",
    docTypes: enforcementDocTypes["bank-levy"],
    steps: [
      { id: 1, name: "Enter Details", description: "Enter bank account information" },
      { id: 2, name: "Generate Documents", description: "Generate writ of execution" },
      { id: 3, name: "File with Court", description: "Submit filing and pay fees" },
      { id: 4, name: "Serve Bank", description: "Process server delivers to bank" },
      { id: 5, name: "Process Levy", description: "Bank holds and releases funds" },
    ]
  },
  "property-lien": {
    title: "Property Lien",
    description: "Record judgment lien on real property",
    icon: Home,
    color: "text-purple-600 bg-purple-100",
    actionType: "property_lien",
    docTypes: enforcementDocTypes["property-lien"],
    steps: [
      { id: 1, name: "Enter Details", description: "Enter property information" },
      { id: 2, name: "Generate Documents", description: "Generate lien certificate" },
      { id: 3, name: "Record with County", description: "File with Register of Deeds" },
      { id: 4, name: "Monitor Property", description: "Watch for sale or refinance" },
    ]
  },
  "vehicle-seizure": {
    title: "Vehicle Seizure",
    description: "Levy on debtor's vehicle",
    icon: Car,
    color: "text-orange-600 bg-orange-100",
    actionType: "vehicle_seizure",
    docTypes: enforcementDocTypes["vehicle-seizure"],
    steps: [
      { id: 1, name: "Enter Details", description: "Enter vehicle information" },
      { id: 2, name: "Generate Documents", description: "Generate writ of execution" },
      { id: 3, name: "Coordinate Sheriff", description: "Schedule vehicle pickup" },
      { id: 4, name: "Process Seizure", description: "Sheriff seizes and auctions" },
    ]
  }
};

export default function EnforcementWorkflow() {
  const { caseId, actionType } = useParams<{ caseId: string; actionType: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  const [currentStep, setCurrentStep] = useState(1);
  const [employerName, setEmployerName] = useState("");
  const [employerAddress, setEmployerAddress] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankAddress, setBankAddress] = useState("");
  const [accountLast4, setAccountLast4] = useState("");
  const [propertyAddress, setPropertyAddress] = useState("");
  const [estimatedValue, setEstimatedValue] = useState("");
  const [vehicleInfo, setVehicleInfo] = useState("");
  const [notes, setNotes] = useState("");
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [generatingDoc, setGeneratingDoc] = useState<string | null>(null);
  const [generatedDocuments, setGeneratedDocuments] = useState<any[]>([]);
  const [enforcementActionId, setEnforcementActionId] = useState<string | null>(null);
  const [costDialogOpen, setCostDialogOpen] = useState(false);

  const config = actionType ? workflowConfig[actionType as keyof typeof workflowConfig] : null;

  // Fetch case data
  const { data: caseData, isLoading: caseLoading } = useQuery({
    queryKey: ["case", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cases")
        .select("*")
        .eq("id", caseId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  // Fetch templates for this action type and state
  const { data: templates } = useQuery({
    queryKey: ["enforcement-templates", actionType, caseData?.judgment_state],
    queryFn: async () => {
      const state = caseData?.judgment_state || "MI";
      const docTypes = (config?.docTypes || []) as Database["public"]["Enums"]["document_type"][];
      const { data, error } = await supabase
        .from("document_templates")
        .select("*")
        .eq("is_active", true)
        .or(`state.eq.${state},state.is.null`)
        .in("document_type", docTypes);
      if (error) throw error;
      return data;
    },
    enabled: !!caseData && !!config,
  });

  // Fetch existing enforcement actions for this case
  const { data: existingActions } = useQuery({
    queryKey: ["enforcement-actions", caseId, config?.actionType],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enforcement_actions")
        .select("*")
        .eq("case_id", caseId)
        .eq("action_type", config?.actionType)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!caseId && !!config,
  });

  // Fetch intelligence leads
  const { data: leads } = useQuery({
    queryKey: ["intelligence-leads", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_intelligence_leads")
        .select("*")
        .eq("case_id", caseId)
        .in("status", ["verified", "new"]);
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  // Fetch generated documents for this case
  const { data: caseDocuments, refetch: refetchDocuments } = useQuery({
    queryKey: ["case-enforcement-docs", caseId, config?.actionType],
    queryFn: async () => {
      const docTypes = (config?.docTypes || []) as Database["public"]["Enums"]["document_type"][];
      const { data, error } = await supabase
        .from("documents")
        .select("*")
        .eq("case_id", caseId)
        .in("document_type", docTypes)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!caseId && !!config,
  });

  // Create enforcement action mutation
  const createAction = useMutation({
    mutationFn: async (actionData: any) => {
      const { data: user } = await supabase.auth.getUser();
      
      const { data, error } = await supabase
        .from("enforcement_actions")
        .insert({
          case_id: caseId,
          action_type: config?.actionType,
          status: "pending",
          notes: actionData.notes,
          metadata: actionData.metadata,
          created_by: user.user?.id,
        })
        .select()
        .single();
      
      if (error) throw error;

      await supabase.from("case_activities").insert({
        case_id: caseId,
        activity_type: "EnforcementCreated",
        description: `${config?.title} action initiated`,
        related_enforcement_id: data.id,
      });

      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["enforcement-actions", caseId] });
      setEnforcementActionId(data.id);
      setCurrentStep(2);
      toast.success(`${config?.title} action created - now generate documents`);
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to create enforcement action");
    },
  });

  // Generate document function
  const generateDocument = async (templateId: string, templateName: string) => {
    setGeneratingDoc(templateId);
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      // Build override fields based on action type
      let overrideFields: Record<string, string> = {};
      if (actionType === "wage-garnishment") {
        overrideFields = {
          employer_name: employerName,
          employer_address: employerAddress,
        };
      } else if (actionType === "bank-levy") {
        overrideFields = {
          bank_name: bankName,
          bank_address: bankAddress,
          account_last4: accountLast4,
        };
      } else if (actionType === "property-lien") {
        overrideFields = {
          property_address: propertyAddress,
          estimated_value: estimatedValue,
        };
      } else if (actionType === "vehicle-seizure") {
        overrideFields = {
          vehicle_info: vehicleInfo,
        };
      }

      const response = await supabase.functions.invoke("generate-document", {
        body: {
          case_id: caseId,
          template_id: templateId,
          override_fields: overrideFields,
        },
      });

      if (response.error) throw response.error;
      
      const newDoc = response.data;
      setGeneratedDocuments(prev => [...prev, newDoc]);
      refetchDocuments();
      toast.success(`${templateName} generated successfully`);
      
      // If all docs generated, move to next step
      if (templates && generatedDocuments.length + 1 >= templates.length) {
        setCurrentStep(3);
      }
    } catch (error: any) {
      console.error("Document generation error:", error);
      toast.error(error.message || "Failed to generate document");
    } finally {
      setGeneratingDoc(null);
    }
  };

  // Download document
  const downloadDocument = async (filePath: string, fileName: string) => {
    try {
      const { data, error } = await supabase.storage.from("documents").download(filePath);
      if (error) throw error;
      
      const url = window.URL.createObjectURL(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success("Document downloaded");
    } catch (error: any) {
      toast.error("Failed to download document");
    }
  };

  const handleSubmitDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    
    let metadata: any = { notes };

    if (actionType === "wage-garnishment") {
      if (!employerName) {
        toast.error("Employer name is required");
        return;
      }
      metadata = { ...metadata, employer_name: employerName, employer_address: employerAddress, employer_org_id: selectedOrgId };
    } else if (actionType === "bank-levy") {
      if (!bankName) {
        toast.error("Bank name is required");
        return;
      }
      metadata = { ...metadata, bank_name: bankName, bank_address: bankAddress, account_last4: accountLast4 };
    } else if (actionType === "property-lien") {
      if (!propertyAddress) {
        toast.error("Property address is required");
        return;
      }
      metadata = { ...metadata, property_address: propertyAddress, estimated_value: estimatedValue };
    } else if (actionType === "vehicle-seizure") {
      if (!vehicleInfo) {
        toast.error("Vehicle information is required");
        return;
      }
      metadata = { ...metadata, vehicle_info: vehicleInfo };
    }

    createAction.mutate({ notes, metadata });
  };

  // Get relevant intelligence based on action type
  const getRelevantLeads = () => {
    if (!leads) return [];
    if (actionType === "wage-garnishment") {
      return leads.filter(l => l.lead_type === "employment");
    } else if (actionType === "bank-levy") {
      return leads.filter(l => l.lead_type === "bank" || l.lead_type === "bank_account");
    } else if (actionType === "property-lien") {
      return leads.filter(l => l.lead_type === "address" || l.lead_type === "property");
    } else if (actionType === "vehicle-seizure") {
      return leads.filter(l => l.lead_type === "vehicle");
    }
    return leads;
  };

  // Auto-populate from intelligence lead
  const applyLeadData = (lead: any) => {
    const data = lead.data || {};
    if (actionType === "wage-garnishment") {
      setEmployerName(data.employer_name || data.company || data.name || "");
      setEmployerAddress(data.employer_address || data.address || "");
      toast.success("Employer information applied from intelligence");
    } else if (actionType === "bank-levy") {
      setBankName(data.bank_name || data.institution || data.name || "");
      setBankAddress(data.bank_address || data.branch_address || data.address || "");
      setAccountLast4(data.account_last4 || data.account_number_last4 || "");
      toast.success("Bank information applied from intelligence");
    } else if (actionType === "property-lien") {
      setPropertyAddress(data.property_address || data.address || data.full_address || "");
      setEstimatedValue(data.estimated_value || data.value || "");
      toast.success("Property information applied from intelligence");
    } else if (actionType === "vehicle-seizure") {
      const vehicleDesc = [data.year, data.make, data.model, data.vin].filter(Boolean).join(" ");
      setVehicleInfo(vehicleDesc || data.description || "");
      toast.success("Vehicle information applied from intelligence");
    }
  };

  if (!config) {
    return (
      <DashboardLayout userRole="admin">
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Invalid Workflow
            </CardTitle>
            <CardDescription>
              The specified enforcement workflow type is not valid.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate(-1)} variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Go Back
            </Button>
          </CardContent>
        </Card>
      </DashboardLayout>
    );
  }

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

  const IconComponent = config.icon;
  const relevantLeads = getRelevantLeads();
  const stepProgress = (currentStep / config.steps.length) * 100;

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => navigate(`/admin/cases/${caseId}`)}
              className="mb-2"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Case
            </Button>
            <div className="flex items-center gap-3">
              <div className={`p-3 rounded-lg ${config.color}`}>
                <IconComponent className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-3xl font-bold">{config.title}</h1>
                <p className="text-muted-foreground">
                  Case #{caseData?.case_number} - {caseData?.debtor_name}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Progress Steps */}
        <Card>
          <CardContent className="pt-6">
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Workflow Progress</span>
                <span className="text-sm text-muted-foreground">Step {currentStep} of {config.steps.length}</span>
              </div>
              <Progress value={stepProgress} className="h-2" />
            </div>
            <div className="flex justify-between">
              {config.steps.map((step, idx) => (
                <div 
                  key={step.id} 
                  className={`flex flex-col items-center text-center flex-1 ${
                    step.id <= currentStep ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-2 ${
                    step.id < currentStep ? "bg-primary text-primary-foreground" : 
                    step.id === currentStep ? "bg-primary/20 border-2 border-primary" : 
                    "bg-muted"
                  }`}>
                    {step.id < currentStep ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <span className="text-sm font-medium">{step.id}</span>
                    )}
                  </div>
                  <span className="text-xs font-medium">{step.name}</span>
                  <span className="text-xs text-muted-foreground hidden md:block">{step.description}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue={caseData?.judgment_state === "MN" ? "detailed-workflow" : "workflow"} className="space-y-6">
          <TabsList>
            {caseData?.judgment_state === "MN" && (
              <TabsTrigger value="detailed-workflow" className="gap-2">
                <ListChecks className="h-4 w-4" />
                MN Workflow
              </TabsTrigger>
            )}
            <TabsTrigger value="workflow">Quick Steps</TabsTrigger>
            <TabsTrigger value="documents">
              Generated Documents
              {caseDocuments && caseDocuments.length > 0 && (
                <Badge className="ml-2" variant="secondary">{caseDocuments.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="existing">
              Existing Actions
              {existingActions && existingActions.length > 0 && (
                <Badge className="ml-2" variant="secondary">{existingActions.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="intelligence">
              Intelligence
              {relevantLeads.length > 0 && (
                <Badge className="ml-2" variant="secondary">{relevantLeads.length}</Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Detailed MN Workflow Tab */}
          {caseData?.judgment_state === "MN" && (
            <TabsContent value="detailed-workflow">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  {enforcementActionId ? (
                    <WorkflowTracker
                      caseId={caseId!}
                      enforcementActionId={enforcementActionId}
                      enforcementType={config?.actionType || "wage_garnishment"}
                      stateCode="MN"
                      onGenerateDocument={(docType) => {
                        toast.info(`Generating ${docType}...`);
                      }}
                      generatingDoc={generatingDoc}
                    />
                  ) : (
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <ListChecks className="h-5 w-5" />
                          Start Minnesota Workflow
                        </CardTitle>
                        <CardDescription>
                          Complete step 1 in "Quick Steps" to create an enforcement action, then return here for detailed workflow guidance.
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground mb-4">
                          The Minnesota workflow includes {actionType === "wage-garnishment" ? "12-17" : "multiple"} detailed steps with court filings, waiting periods, and document generation.
                        </p>
                        <Button onClick={() => setCurrentStep(1)}>
                          Go to Quick Steps
                          <ChevronRight className="ml-2 h-4 w-4" />
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                </div>
                
                {/* Sidebar with case summary */}
                <div className="space-y-4">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Case Summary</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Debtor:</span>
                        <span className="font-medium">{caseData?.debtor_name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Judgment:</span>
                        <span className="font-medium">${caseData?.original_judgment_amount?.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">State:</span>
                        <span className="font-medium">{caseData?.judgment_state}</span>
                      </div>
                      {employerName && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Employer:</span>
                          <span className="font-medium truncate max-w-[150px]">{employerName}</span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                  
                  {relevantLeads.length > 0 && (
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <Lightbulb className="h-4 w-4 text-amber-500" />
                          Intelligence Available
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <Badge variant="secondary">{relevantLeads.length} lead(s)</Badge>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            </TabsContent>
          )}

          {/* Main Workflow Tab */}
          <TabsContent value="workflow">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Step 1: Enter Details */}
              <Card className={`lg:col-span-2 ${currentStep === 1 ? "ring-2 ring-primary" : ""}`}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm flex items-center justify-center">1</span>
                      Enter {config.title} Details
                    </CardTitle>
                    {currentStep > 1 && <Badge variant="secondary"><CheckCircle2 className="h-3 w-3 mr-1" />Completed</Badge>}
                  </div>
                  <CardDescription>Fill in the target information or use intelligence data below</CardDescription>
                </CardHeader>
                <CardContent>
                  {/* Intelligence Suggestions Panel - show at step 1 */}
                  {currentStep === 1 && relevantLeads.length > 0 && (
                    <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                      <div className="flex items-center gap-2 mb-3">
                        <Lightbulb className="h-5 w-5 text-amber-600" />
                        <h4 className="font-medium text-amber-900">Intelligence Available</h4>
                        <Badge variant="secondary" className="ml-auto">{relevantLeads.length} lead(s)</Badge>
                      </div>
                      <div className="space-y-2">
                        {relevantLeads.slice(0, 3).map((lead) => {
                          const data = lead.data as Record<string, any> || {};
                          const displayName = data.employer_name || data.company || data.bank_name || 
                            data.institution || data.address || data.property_address || 
                            data.description || lead.source;
                          return (
                            <div key={lead.id} className="flex items-center justify-between p-2 bg-background rounded border">
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-sm truncate">{displayName}</p>
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                  <span className="capitalize">{lead.lead_type.replace(/_/g, " ")}</span>
                                  {lead.confidence_score && (
                                    <Badge variant={lead.confidence_score >= 0.8 ? "default" : "secondary"} className="text-xs">
                                      {Math.round(lead.confidence_score * 100)}% conf
                                    </Badge>
                                  )}
                                  <span className="capitalize">{lead.status}</span>
                                </div>
                              </div>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => applyLeadData(lead)}
                                className="ml-2"
                              >
                                Use This
                              </Button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <form onSubmit={handleSubmitDetails} className="space-y-4">
                    {/* Wage Garnishment Fields */}
                    {actionType === "wage-garnishment" && (
                      <>
                        <div>
                          <Label>Employer Name *</Label>
                          <RolodexAutocomplete
                            type="employer"
                            onSelect={(org) => {
                              setSelectedOrgId(org.id);
                              setEmployerName(org.display_name || org.legal_name);
                              const addr = org.contact_methods?.find(c => c.method_type === 'address' && c.is_primary);
                              if (addr) setEmployerAddress(addr.value);
                            }}
                            placeholder="Search employers..."
                          />
                          <Input
                            className="mt-2"
                            value={employerName}
                            onChange={(e) => setEmployerName(e.target.value)}
                            placeholder="Or enter employer name manually"
                            disabled={currentStep > 1}
                          />
                        </div>
                        <div>
                          <Label>Employer Address *</Label>
                          <Input
                            value={employerAddress}
                            onChange={(e) => setEmployerAddress(e.target.value)}
                            placeholder="Full mailing address"
                            disabled={currentStep > 1}
                          />
                        </div>
                      </>
                    )}

                    {/* Bank Levy Fields */}
                    {actionType === "bank-levy" && (
                      <>
                        <div>
                          <Label>Bank Name *</Label>
                          <Input
                            value={bankName}
                            onChange={(e) => setBankName(e.target.value)}
                            placeholder="e.g., Chase Bank"
                            disabled={currentStep > 1}
                          />
                        </div>
                        <div>
                          <Label>Bank Branch Address</Label>
                          <Input
                            value={bankAddress}
                            onChange={(e) => setBankAddress(e.target.value)}
                            placeholder="Branch address for service"
                            disabled={currentStep > 1}
                          />
                        </div>
                        <div>
                          <Label>Account Last 4 Digits (if known)</Label>
                          <Input
                            value={accountLast4}
                            onChange={(e) => setAccountLast4(e.target.value)}
                            placeholder="****"
                            maxLength={4}
                            disabled={currentStep > 1}
                          />
                        </div>
                      </>
                    )}

                    {/* Property Lien Fields */}
                    {actionType === "property-lien" && (
                      <>
                        <div>
                          <Label>Property Address *</Label>
                          <Input
                            value={propertyAddress}
                            onChange={(e) => setPropertyAddress(e.target.value)}
                            placeholder="Full property address"
                            disabled={currentStep > 1}
                          />
                        </div>
                        <div>
                          <Label>Estimated Property Value</Label>
                          <Input
                            value={estimatedValue}
                            onChange={(e) => setEstimatedValue(e.target.value)}
                            placeholder="$0.00"
                            disabled={currentStep > 1}
                          />
                        </div>
                      </>
                    )}

                    {/* Vehicle Seizure Fields */}
                    {actionType === "vehicle-seizure" && (
                      <>
                        <div>
                          <Label>Vehicle Information *</Label>
                          <Input
                            value={vehicleInfo}
                            onChange={(e) => setVehicleInfo(e.target.value)}
                            placeholder="Year, Make, Model, VIN"
                            disabled={currentStep > 1}
                          />
                        </div>
                      </>
                    )}

                    <div>
                      <Label>Notes</Label>
                      <Textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Any additional notes..."
                        rows={3}
                        disabled={currentStep > 1}
                      />
                    </div>

                    {currentStep === 1 && (
                      <Button type="submit" disabled={createAction.isPending} className="w-full">
                        {createAction.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Creating Action...
                          </>
                        ) : (
                          <>
                            Save & Continue to Documents
                            <ChevronRight className="ml-2 h-4 w-4" />
                          </>
                        )}
                      </Button>
                    )}
                  </form>
                </CardContent>
              </Card>

              {/* Step 2: Generate Documents */}
              <Card className={`${currentStep === 2 ? "ring-2 ring-primary" : ""}`}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <span className={`w-6 h-6 rounded-full text-sm flex items-center justify-center ${
                        currentStep >= 2 ? "bg-primary text-primary-foreground" : "bg-muted"
                      }`}>2</span>
                      Generate Documents
                    </CardTitle>
                    {currentStep > 2 && <Badge variant="secondary"><CheckCircle2 className="h-3 w-3 mr-1" />Completed</Badge>}
                  </div>
                  <CardDescription>Generate required legal documents</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {currentStep < 2 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Complete step 1 to generate documents
                    </p>
                  ) : templates && templates.length > 0 ? (
                    templates.map((template) => {
                      const isGenerated = caseDocuments?.some(d => d.template_id === template.id);
                      return (
                        <div key={template.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center gap-3">
                            <FileText className={`h-5 w-5 ${isGenerated ? "text-green-600" : "text-muted-foreground"}`} />
                            <div>
                              <p className="font-medium text-sm">{template.name}</p>
                              <p className="text-xs text-muted-foreground">{template.state || "All States"}</p>
                            </div>
                          </div>
                          {isGenerated ? (
                            <Badge variant="secondary" className="bg-green-100 text-green-700">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              Generated
                            </Badge>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => generateDocument(template.id, template.name)}
                              disabled={generatingDoc === template.id}
                            >
                              {generatingDoc === template.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <>
                                  <FileDown className="h-4 w-4 mr-1" />
                                  Generate
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No templates available for {caseData?.judgment_state || "this state"}
                    </p>
                  )}

                  {currentStep === 2 && caseDocuments && caseDocuments.length > 0 && (
                    <Button 
                      variant="outline" 
                      className="w-full mt-4"
                      onClick={() => setCurrentStep(3)}
                    >
                      Continue to Filing
                      <ChevronRight className="ml-2 h-4 w-4" />
                    </Button>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Steps 3-5 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
              {/* Step 3: File with Court */}
              <Card className={`${currentStep === 3 ? "ring-2 ring-primary" : ""}`}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <span className={`w-6 h-6 rounded-full text-sm flex items-center justify-center ${
                      currentStep >= 3 ? "bg-primary text-primary-foreground" : "bg-muted"
                    }`}>3</span>
                    File with Court
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {currentStep >= 3 ? (
                    <>
                      <p className="text-sm text-muted-foreground">
                        Download documents and file with the {caseData?.court_name || "appropriate court"}.
                      </p>
                      <div className="space-y-2">
                        {caseDocuments?.map((doc) => (
                          <Button 
                            key={doc.id}
                            variant="outline" 
                            size="sm" 
                            className="w-full justify-start"
                            onClick={() => downloadDocument(doc.file_path, doc.file_name)}
                          >
                            <Download className="h-4 w-4 mr-2" />
                            {doc.file_name}
                          </Button>
                        ))}
                      </div>
                      <Button variant="outline" className="w-full" onClick={() => setCostDialogOpen(true)}>
                        <DollarSign className="h-4 w-4 mr-2" />
                        Record Costs & Mark Filed
                      </Button>
                      <CostPromptDialog
                        open={costDialogOpen}
                        onOpenChange={setCostDialogOpen}
                        caseId={caseId!}
                        documentType={config?.actionType.replace(/_/g, ' ')}
                        onCostRecorded={() => {
                          setCurrentStep(4);
                          queryClient.invalidateQueries({ queryKey: ["case", caseId] });
                        }}
                      />
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Complete previous steps first
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Step 4: Service */}
              <Card className={`${currentStep === 4 ? "ring-2 ring-primary" : ""}`}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <span className={`w-6 h-6 rounded-full text-sm flex items-center justify-center ${
                      currentStep >= 4 ? "bg-primary text-primary-foreground" : "bg-muted"
                    }`}>4</span>
                    Serve Documents
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {currentStep >= 4 ? (
                    <div className="space-y-3">
                      <p className="text-sm text-muted-foreground">
                        Assign to process server for service.
                      </p>
                      <Button variant="outline" className="w-full">
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Assign Process Server
                      </Button>
                      <Button variant="outline" className="w-full" onClick={() => setCurrentStep(5)}>
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        Mark as Served
                      </Button>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Complete previous steps first
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Step 5: Track */}
              <Card className={`${currentStep === 5 ? "ring-2 ring-primary" : ""}`}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <span className={`w-6 h-6 rounded-full text-sm flex items-center justify-center ${
                      currentStep >= 5 ? "bg-primary text-primary-foreground" : "bg-muted"
                    }`}>5</span>
                    Track & Monitor
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {currentStep >= 5 ? (
                    <div className="space-y-3">
                      <p className="text-sm text-muted-foreground">
                        Monitor for payments and responses.
                      </p>
                      <Badge variant="outline" className="w-full justify-center">
                        <Clock className="h-4 w-4 mr-2" />
                        Awaiting Response
                      </Badge>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Complete previous steps first
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Generated Documents Tab */}
          <TabsContent value="documents">
            <Card>
              <CardHeader>
                <CardTitle>Generated Documents</CardTitle>
                <CardDescription>All documents generated for this enforcement action</CardDescription>
              </CardHeader>
              <CardContent>
                {caseDocuments && caseDocuments.length > 0 ? (
                  <div className="space-y-3">
                    {caseDocuments.map((doc) => (
                      <div key={doc.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <FileText className="h-5 w-5 text-primary" />
                          <div>
                            <p className="font-medium">{doc.file_name}</p>
                            <p className="text-sm text-muted-foreground">
                              Generated: {new Date(doc.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => downloadDocument(doc.file_path, doc.file_name)}
                          >
                            <Download className="h-4 w-4 mr-1" />
                            Download
                          </Button>
                          <Button variant="outline" size="sm">
                            <Printer className="h-4 w-4 mr-1" />
                            Print
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center py-8 text-muted-foreground">
                    No documents generated yet. Complete step 2 to generate documents.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Existing Actions Tab */}
          <TabsContent value="existing">
            <Card>
              <CardHeader>
                <CardTitle>Existing {config.title} Actions</CardTitle>
              </CardHeader>
              <CardContent>
                {existingActions && existingActions.length > 0 ? (
                  <div className="space-y-4">
                    {existingActions.map((action: any) => (
                      <div key={action.id} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Badge variant={action.status === 'completed' ? 'default' : 'secondary'}>
                              {action.status}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              Created {new Date(action.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          {action.amount_collected > 0 && (
                            <span className="font-semibold text-green-600">
                              ${action.amount_collected.toLocaleString()} collected
                            </span>
                          )}
                        </div>
                        {action.notes && (
                          <p className="text-sm text-muted-foreground">{action.notes}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center py-8 text-muted-foreground">
                    No existing {config.title.toLowerCase()} actions for this case
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Intelligence Tab */}
          <TabsContent value="intelligence">
            <Card>
              <CardHeader>
                <CardTitle>Relevant Intelligence</CardTitle>
                <CardDescription>
                  Intelligence leads that may help with this {config.title.toLowerCase()}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {relevantLeads.length > 0 ? (
                  <div className="space-y-4">
                    {relevantLeads.map((lead: any) => (
                      <div key={lead.id} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <Badge>{lead.lead_type}</Badge>
                          <Badge variant="outline">{lead.source}</Badge>
                        </div>
                        <pre className="text-sm bg-muted p-2 rounded overflow-auto">
                          {JSON.stringify(lead.data, null, 2)}
                        </pre>
                        {lead.confidence_score && (
                          <p className="text-xs text-muted-foreground mt-2">
                            Confidence: {Math.round(lead.confidence_score * 100)}%
                          </p>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          className="mt-2"
                          onClick={() => {
                            if (actionType === "wage-garnishment" && lead.data.employer_name) {
                              setEmployerName(lead.data.employer_name);
                              setEmployerAddress(lead.data.employer_address || lead.data.address || "");
                            } else if (actionType === "bank-levy" && lead.data.bank_name) {
                              setBankName(lead.data.bank_name);
                              setAccountLast4(lead.data.account_last4 || "");
                            } else if (actionType === "property-lien" && lead.data.address) {
                              setPropertyAddress(lead.data.address);
                              setEstimatedValue(lead.data.estimated_value?.toString() || lead.data.assessed_value?.toString() || "");
                            }
                            toast.success("Form pre-filled with lead data");
                          }}
                        >
                          Use This Data
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground mb-4">No relevant intelligence leads found</p>
                    <Button 
                      variant="outline"
                      onClick={() => navigate(`/admin/debtor-intelligence/${caseId}`)}
                    >
                      Run Intelligence Search
                    </Button>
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
