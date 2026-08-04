import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Edit, Trash2, ArrowDown, CheckCircle2, AlertCircle, Clock, X, Tag, ChevronDown, ChevronRight, FileText, Building2, Bell, DollarSign, Lightbulb, Upload } from "lucide-react";

interface Procedure {
  id: string;
  state_code: string;
  enforcement_type: string;
  step_number: number;
  step_name: string;
  step_description: string | null;
  timing_requirements: string | null;
  statutory_basis: string | null;
  is_mandatory: boolean;
  notes: string | null;
  tags: string[] | null;
  created_at: string;
  // New workflow fields
  performed_by: string | null;
  step_type: string | null;
  requires_court_filing: boolean | null;
  filing_method: string | null;
  documents_submitted: string[] | null;
  court_processing_time: string | null;
  court_returns: string | null;
  court_return_method: string | null;
  blocked_until: string | null;
  blocking_event_type: string | null;
  blocking_days: number | null;
  requires_debtor_notice: boolean | null;
  notice_type: string | null;
  notice_timing: string | null;
  notice_wait_days: number | null;
  debtor_can_respond: string | null;
  if_debtor_responds: string | null;
  if_debtor_silent: string | null;
  court_fee_amount: number | null;
  court_fee_description: string | null;
  sheriff_fee_amount: number | null;
  sheriff_fee_description: string | null;
  other_fees: any;
  requires_generated_document: boolean | null;
  generated_document_types: string[] | null;
  common_mistakes: string | null;
  tips: string | null;
  county_variations: string | null;
}

const STATES = [
  { code: "MN", name: "Minnesota" },
  { code: "MI", name: "Michigan" },
  { code: "IL", name: "Illinois" },
  { code: "WI", name: "Wisconsin" },
  { code: "IN", name: "Indiana" },
];

const ENFORCEMENT_TYPES = [
  { value: "judgment_docketing", label: "Judgment Docketing" },
  { value: "asset_discovery", label: "Asset Discovery" },
  { value: "wage_garnishment", label: "Wage Garnishment" },
  { value: "bank_levy", label: "Bank Levy" },
  { value: "property_levy", label: "Property Levy" },
  { value: "real_estate_lien", label: "Real Estate Lien" },
  { value: "vehicle_levy", label: "Vehicle Levy" },
  { value: "business_asset_levy", label: "Business Asset Levy" },
  { value: "turnover", label: "Turnover Order" },
  { value: "receivership", label: "Receivership" },
  { value: "contempt", label: "Contempt Proceeding" },
  { value: "foreign_judgment", label: "Foreign Judgment" },
  { value: "judgment_renewal", label: "Judgment Renewal" },
];

const COMMON_TAGS = [
  "path_a", "path_b", "shared", "prerequisite",
  "safe_deposit_box", "charging_order", "llc_interest", "ucc_lien",
  "keeper_levy", "till_tap", "debtor_exam", "financial_disclosure",
  "conciliation_court", "district_court", "subpoena", "deposition",
  "exemption", "garnishee", "writ", "service_of_process",
  "garnishment_summons", "sheriff_levy", "execution"
];

const PERFORMED_BY_OPTIONS = [
  { value: "creditor", label: "Creditor" },
  { value: "court", label: "Court" },
  { value: "sheriff", label: "Sheriff" },
  { value: "employer", label: "Employer" },
  { value: "bank", label: "Bank" },
  { value: "process_server", label: "Process Server" },
  { value: "attorney", label: "Attorney" },
];

const STEP_TYPE_OPTIONS = [
  { value: "preparation", label: "Preparation" },
  { value: "filing", label: "Filing" },
  { value: "service", label: "Service" },
  { value: "waiting", label: "Waiting Period" },
  { value: "court_action", label: "Court Action" },
  { value: "third_party_action", label: "Third Party Action" },
  { value: "collection", label: "Collection" },
  { value: "notification", label: "Notification" },
];

const FILING_METHOD_OPTIONS = [
  { value: "e_file", label: "E-File" },
  { value: "mail", label: "Mail" },
  { value: "in_person", label: "In Person" },
  { value: "sheriff_delivery", label: "Sheriff Delivery" },
];

const COURT_RETURNS_OPTIONS = [
  { value: "writ_of_execution", label: "Writ of Execution" },
  { value: "filed_stamped_copy", label: "Filed/Stamped Copy" },
  { value: "court_order", label: "Court Order" },
  { value: "docket_number", label: "Docket Number" },
  { value: "nothing", label: "Nothing (proceed immediately)" },
];

const BLOCKING_EVENT_OPTIONS = [
  { value: "document_received", label: "Document Received" },
  { value: "time_passed", label: "Time Period Passed" },
  { value: "no_response", label: "No Response from Debtor" },
  { value: "court_approval", label: "Court Approval" },
  { value: "payment_received", label: "Payment/Fee Received" },
];

const NOTICE_TYPE_OPTIONS = [
  { value: "intent_to_garnish", label: "Intent to Garnish" },
  { value: "exemption_notice", label: "Exemption Notice" },
  { value: "final_notice", label: "Final Notice" },
  { value: "levy_notice", label: "Levy Notice" },
  { value: "debtor_exam_summons", label: "Debtor Exam Summons" },
];

const GENERATED_DOC_OPTIONS = [
  { value: "cover_letter", label: "Cover Letter" },
  { value: "proof_of_service", label: "Proof of Service" },
  { value: "instruction_sheet", label: "Sheriff Instruction Sheet" },
  { value: "balance_calculation", label: "Balance Calculation" },
  { value: "objection_motion", label: "Objection Motion" },
  { value: "affidavit", label: "Affidavit" },
];

export default function EnforcementProcedures() {
  const [selectedState, setSelectedState] = useState("MN");
  const [selectedType, setSelectedType] = useState("wage_garnishment");
  const [procedures, setProcedures] = useState<Procedure[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingProcedure, setEditingProcedure] = useState<Procedure | null>(null);
  const [showBulkImportDialog, setShowBulkImportDialog] = useState(false);
  const [bulkImportJson, setBulkImportJson] = useState("");
  const [bulkImporting, setBulkImporting] = useState(false);
  
  // Collapsible sections
  const [openSections, setOpenSections] = useState({
    basic: true,
    court: false,
    blocking: false,
    debtor: false,
    fees: false,
    documents: false,
    tips: false,
  });
  
  // Form state
  const [formData, setFormData] = useState({
    step_number: 1,
    step_name: "",
    step_description: "",
    timing_requirements: "",
    statutory_basis: "",
    is_mandatory: true,
    notes: "",
    tags: [] as string[],
    // New fields
    performed_by: "",
    step_type: "",
    requires_court_filing: false,
    filing_method: "",
    documents_submitted: [] as string[],
    court_processing_time: "",
    court_returns: "",
    court_return_method: "",
    blocked_until: "",
    blocking_event_type: "",
    blocking_days: 0,
    requires_debtor_notice: false,
    notice_type: "",
    notice_timing: "",
    notice_wait_days: 0,
    debtor_can_respond: "",
    if_debtor_responds: "",
    if_debtor_silent: "",
    court_fee_amount: 0,
    court_fee_description: "",
    sheriff_fee_amount: 0,
    sheriff_fee_description: "",
    other_fees: {} as Record<string, any>,
    requires_generated_document: false,
    generated_document_types: [] as string[],
    common_mistakes: "",
    tips: "",
    county_variations: "",
  });

  const [tagInput, setTagInput] = useState("");

  useEffect(() => {
    fetchProcedures();
  }, [selectedState, selectedType]);

  const fetchProcedures = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("enforcement_procedures")
        .select("*")
        .eq("state_code", selectedState)
        .eq("enforcement_type", selectedType)
        .order("step_number");

      if (error) throw error;
      setProcedures(data || []);
    } catch (error: any) {
      console.error("Error fetching procedures:", error);
      toast.error("Failed to load procedures");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProcedure = async () => {
    if (!formData.step_name) {
      toast.error("Please provide a step name");
      return;
    }

    try {
      const procedureData = {
        state_code: selectedState,
        enforcement_type: selectedType,
        step_number: formData.step_number,
        step_name: formData.step_name,
        step_description: formData.step_description || null,
        timing_requirements: formData.timing_requirements || null,
        statutory_basis: formData.statutory_basis || null,
        is_mandatory: formData.is_mandatory,
        notes: formData.notes || null,
        tags: formData.tags.length > 0 ? formData.tags : null,
        // New fields
        performed_by: formData.performed_by || null,
        step_type: formData.step_type || null,
        requires_court_filing: formData.requires_court_filing,
        filing_method: formData.filing_method || null,
        documents_submitted: formData.documents_submitted.length > 0 ? formData.documents_submitted : null,
        court_processing_time: formData.court_processing_time || null,
        court_returns: formData.court_returns || null,
        court_return_method: formData.court_return_method || null,
        blocked_until: formData.blocked_until || null,
        blocking_event_type: formData.blocking_event_type || null,
        blocking_days: formData.blocking_days || null,
        requires_debtor_notice: formData.requires_debtor_notice,
        notice_type: formData.notice_type || null,
        notice_timing: formData.notice_timing || null,
        notice_wait_days: formData.notice_wait_days || null,
        debtor_can_respond: formData.debtor_can_respond || null,
        if_debtor_responds: formData.if_debtor_responds || null,
        if_debtor_silent: formData.if_debtor_silent || null,
        court_fee_amount: formData.court_fee_amount || null,
        court_fee_description: formData.court_fee_description || null,
        sheriff_fee_amount: formData.sheriff_fee_amount || null,
        sheriff_fee_description: formData.sheriff_fee_description || null,
        other_fees: Object.keys(formData.other_fees).length > 0 ? formData.other_fees : null,
        requires_generated_document: formData.requires_generated_document,
        generated_document_types: formData.generated_document_types.length > 0 ? formData.generated_document_types : null,
        common_mistakes: formData.common_mistakes || null,
        tips: formData.tips || null,
        county_variations: formData.county_variations || null,
      };

      if (editingProcedure) {
        const { error } = await supabase
          .from("enforcement_procedures")
          .update(procedureData)
          .eq("id", editingProcedure.id);
        if (error) throw error;
        toast.success("Procedure updated");
      } else {
        const { error } = await supabase
          .from("enforcement_procedures")
          .insert(procedureData);
        if (error) throw error;
        toast.success("Procedure added");
      }

      setShowAddDialog(false);
      setEditingProcedure(null);
      resetForm();
      fetchProcedures();
    } catch (error: any) {
      console.error("Error saving procedure:", error);
      toast.error(error.message || "Failed to save procedure");
    }
  };

  const handleDeleteProcedure = async (id: string) => {
    if (!confirm("Are you sure you want to delete this step?")) return;
    
    try {
      const { error } = await supabase
        .from("enforcement_procedures")
        .delete()
        .eq("id", id);
      if (error) throw error;
      toast.success("Step deleted");
      fetchProcedures();
    } catch (error: any) {
      toast.error("Failed to delete step");
    }
  };

  const handleBulkImport = async () => {
    if (!bulkImportJson.trim()) {
      toast.error("Please paste JSON data");
      return;
    }

    setBulkImporting(true);
    try {
      const parsed = JSON.parse(bulkImportJson);
      const items = Array.isArray(parsed) ? parsed : [parsed];
      
      // Map JSON fields to database fields
      const procedures = items.map((item: any) => ({
        state_code: selectedState,
        enforcement_type: item.track 
          ? `wage_garnishment_${item.track}` 
          : selectedType,
        step_number: typeof item.step_number === 'string' 
          ? parseInt(item.step_number.replace(/[^0-9]/g, '')) || 0 
          : item.step_number,
        step_name: item.step_name,
        step_description: item.step_description || null,
        timing_requirements: item.timing_requirements || null,
        statutory_basis: item.statutory_basis || null,
        is_mandatory: item.is_mandatory ?? true,
        notes: item.notes || null,
        tags: item.tags || null,
        performed_by: item.performed_by || null,
        step_type: item.step_type || null,
        requires_court_filing: item.requires_court_filing ?? false,
        filing_method: item.filing_method || null,
        documents_submitted: item.documents_submitted || null,
        court_processing_time: item.court_processing_time || null,
        court_returns: item.court_returns || null,
        court_return_method: item.court_return_method || null,
        blocked_until: item.blocked_until || null,
        blocking_event_type: item.blocking_event_type || null,
        blocking_days: item.blocking_days || null,
        requires_debtor_notice: item.requires_debtor_notice ?? false,
        notice_type: item.notice_type || null,
        notice_timing: item.notice_timing || null,
        notice_wait_days: item.notice_wait_days || null,
        debtor_can_respond: item.debtor_can_respond || null,
        if_debtor_responds: item.if_debtor_responds || null,
        if_debtor_silent: item.if_debtor_silent || null,
        court_fee_amount: item.court_fee_amount || null,
        court_fee_description: item.court_fee_description || null,
        sheriff_fee_amount: item.sheriff_fee_amount || null,
        sheriff_fee_description: item.sheriff_fee_description || null,
        other_fees: item.other_fees || null,
        requires_generated_document: item.requires_generated_document ?? false,
        generated_document_types: item.generated_document_types || null,
        common_mistakes: item.common_mistakes || null,
        tips: item.tips || null,
        county_variations: item.county_variations || null,
        trigger_to_next_step: item.trigger_to_next_step || null,
      }));

      const { error } = await supabase
        .from("enforcement_procedures")
        .insert(procedures);

      if (error) throw error;

      toast.success(`${procedures.length} procedures imported successfully`);
      setShowBulkImportDialog(false);
      setBulkImportJson("");
      fetchProcedures();
    } catch (error: any) {
      console.error("Bulk import error:", error);
      toast.error(error.message || "Failed to import procedures - check JSON format");
    } finally {
      setBulkImporting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      step_number: procedures.length + 1,
      step_name: "",
      step_description: "",
      timing_requirements: "",
      statutory_basis: "",
      is_mandatory: true,
      notes: "",
      tags: [],
      performed_by: "",
      step_type: "",
      requires_court_filing: false,
      filing_method: "",
      documents_submitted: [],
      court_processing_time: "",
      court_returns: "",
      court_return_method: "",
      blocked_until: "",
      blocking_event_type: "",
      blocking_days: 0,
      requires_debtor_notice: false,
      notice_type: "",
      notice_timing: "",
      notice_wait_days: 0,
      debtor_can_respond: "",
      if_debtor_responds: "",
      if_debtor_silent: "",
      court_fee_amount: 0,
      court_fee_description: "",
      sheriff_fee_amount: 0,
      sheriff_fee_description: "",
      other_fees: {},
      requires_generated_document: false,
      generated_document_types: [],
      common_mistakes: "",
      tips: "",
      county_variations: "",
    });
    setTagInput("");
    setOpenSections({ basic: true, court: false, blocking: false, debtor: false, fees: false, documents: false, tips: false });
  };

  const openEditDialog = (procedure: Procedure) => {
    setEditingProcedure(procedure);
    setFormData({
      step_number: procedure.step_number,
      step_name: procedure.step_name,
      step_description: procedure.step_description || "",
      timing_requirements: procedure.timing_requirements || "",
      statutory_basis: procedure.statutory_basis || "",
      is_mandatory: procedure.is_mandatory,
      notes: procedure.notes || "",
      tags: procedure.tags || [],
      performed_by: procedure.performed_by || "",
      step_type: procedure.step_type || "",
      requires_court_filing: procedure.requires_court_filing || false,
      filing_method: procedure.filing_method || "",
      documents_submitted: procedure.documents_submitted || [],
      court_processing_time: procedure.court_processing_time || "",
      court_returns: procedure.court_returns || "",
      court_return_method: procedure.court_return_method || "",
      blocked_until: procedure.blocked_until || "",
      blocking_event_type: procedure.blocking_event_type || "",
      blocking_days: procedure.blocking_days || 0,
      requires_debtor_notice: procedure.requires_debtor_notice || false,
      notice_type: procedure.notice_type || "",
      notice_timing: procedure.notice_timing || "",
      notice_wait_days: procedure.notice_wait_days || 0,
      debtor_can_respond: procedure.debtor_can_respond || "",
      if_debtor_responds: procedure.if_debtor_responds || "",
      if_debtor_silent: procedure.if_debtor_silent || "",
      court_fee_amount: procedure.court_fee_amount || 0,
      court_fee_description: procedure.court_fee_description || "",
      sheriff_fee_amount: procedure.sheriff_fee_amount || 0,
      sheriff_fee_description: procedure.sheriff_fee_description || "",
      other_fees: procedure.other_fees || {},
      requires_generated_document: procedure.requires_generated_document || false,
      generated_document_types: procedure.generated_document_types || [],
      common_mistakes: procedure.common_mistakes || "",
      tips: procedure.tips || "",
      county_variations: procedure.county_variations || "",
    });
    setTagInput("");
    setShowAddDialog(true);
  };

  const addTag = (tag: string) => {
    const trimmedTag = tag.trim().toLowerCase().replace(/\s+/g, "_");
    if (trimmedTag && !formData.tags.includes(trimmedTag)) {
      setFormData(prev => ({ ...prev, tags: [...prev.tags, trimmedTag] }));
    }
    setTagInput("");
  };

  const removeTag = (tag: string) => {
    setFormData(prev => ({ ...prev, tags: prev.tags.filter(t => t !== tag) }));
  };

  const toggleGeneratedDocType = (docType: string) => {
    setFormData(prev => ({
      ...prev,
      generated_document_types: prev.generated_document_types.includes(docType)
        ? prev.generated_document_types.filter(d => d !== docType)
        : [...prev.generated_document_types, docType]
    }));
  };

  const openAddDialog = () => {
    resetForm();
    setFormData(prev => ({ ...prev, step_number: procedures.length + 1 }));
    setEditingProcedure(null);
    setShowAddDialog(true);
  };

  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const getStepTypeBadge = (stepType: string | null) => {
    if (!stepType) return null;
    const colors: Record<string, string> = {
      preparation: "bg-blue-100 text-blue-800",
      filing: "bg-purple-100 text-purple-800",
      service: "bg-green-100 text-green-800",
      waiting: "bg-yellow-100 text-yellow-800",
      court_action: "bg-red-100 text-red-800",
      third_party_action: "bg-orange-100 text-orange-800",
      collection: "bg-emerald-100 text-emerald-800",
      notification: "bg-cyan-100 text-cyan-800",
    };
    return (
      <Badge className={colors[stepType] || "bg-gray-100 text-gray-800"}>
        {stepType.replace(/_/g, " ")}
      </Badge>
    );
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Enforcement Procedures</h1>
            <p className="text-muted-foreground">
              Step-by-step workflows with court interactions, waiting periods, and document requirements
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowBulkImportDialog(true)}>
              <Upload className="h-4 w-4 mr-2" />
              Bulk Import
            </Button>
            <Button onClick={openAddDialog}>
              <Plus className="h-4 w-4 mr-2" />
              Add Step
            </Button>
          </div>
        </div>

        {/* State Tabs */}
        <Tabs value={selectedState} onValueChange={setSelectedState}>
          <TabsList className="grid grid-cols-5 w-full max-w-2xl">
            {STATES.map(state => (
              <TabsTrigger key={state.code} value={state.code}>
                {state.code}
              </TabsTrigger>
            ))}
          </TabsList>

          {STATES.map(state => (
            <TabsContent key={state.code} value={state.code} className="space-y-6">
              {/* Enforcement Type Selector */}
              <Card>
                <CardHeader>
                  <CardTitle>{state.name} Enforcement Procedures</CardTitle>
                  <CardDescription>
                    Select an enforcement type to view or edit its procedure steps
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {ENFORCEMENT_TYPES.map(type => (
                      <Button
                        key={type.value}
                        variant={selectedType === type.value ? "default" : "outline"}
                        onClick={() => setSelectedType(type.value)}
                        className="justify-start"
                      >
                        {type.label}
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Procedure Steps */}
              <Card>
                <CardHeader>
                  <CardTitle className="capitalize">
                    {selectedType.replace(/_/g, " ")} Procedure
                  </CardTitle>
                  <CardDescription>
                    {procedures.length} steps defined for {state.name}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="text-center py-8 text-muted-foreground">Loading procedures...</div>
                  ) : procedures.length === 0 ? (
                    <div className="text-center py-8">
                      <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground">
                        No procedure steps defined for {selectedType.replace(/_/g, " ")} in {state.name}
                      </p>
                      <Button 
                        variant="outline" 
                        className="mt-4"
                        onClick={openAddDialog}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add First Step
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {procedures.map((procedure, index) => (
                        <div key={procedure.id}>
                          <div className="flex items-start gap-4 p-4 border rounded-lg">
                            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                              {procedure.step_number}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <h3 className="font-semibold">{procedure.step_name}</h3>
                                {procedure.is_mandatory ? (
                                  <Badge variant="destructive" className="text-xs">Required</Badge>
                                ) : (
                                  <Badge variant="secondary" className="text-xs">Optional</Badge>
                                )}
                                {getStepTypeBadge(procedure.step_type)}
                                {procedure.performed_by && (
                                  <Badge variant="outline" className="text-xs">
                                    {procedure.performed_by}
                                  </Badge>
                                )}
                              </div>
                              {procedure.step_description && (
                                <p className="text-sm text-muted-foreground mb-2">
                                  {procedure.step_description}
                                </p>
                              )}
                              <div className="flex flex-wrap gap-4 text-sm">
                                {procedure.timing_requirements && (
                                  <div className="flex items-center gap-1 text-muted-foreground">
                                    <Clock className="h-4 w-4" />
                                    {procedure.timing_requirements}
                                  </div>
                                )}
                                {procedure.blocking_days && procedure.blocking_days > 0 && (
                                  <div className="flex items-center gap-1 text-orange-600">
                                    <AlertCircle className="h-4 w-4" />
                                    Wait {procedure.blocking_days} days
                                  </div>
                                )}
                                {procedure.requires_court_filing && (
                                  <div className="flex items-center gap-1 text-purple-600">
                                    <Building2 className="h-4 w-4" />
                                    Court Filing
                                  </div>
                                )}
                                {procedure.requires_debtor_notice && (
                                  <div className="flex items-center gap-1 text-cyan-600">
                                    <Bell className="h-4 w-4" />
                                    Debtor Notice
                                  </div>
                                )}
                                {(procedure.court_fee_amount || procedure.sheriff_fee_amount) && (
                                  <div className="flex items-center gap-1 text-green-600">
                                    <DollarSign className="h-4 w-4" />
                                    Fees apply
                                  </div>
                                )}
                              </div>
                              {procedure.tags && procedure.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-2">
                                  {procedure.tags.map(tag => (
                                    <Badge key={tag} variant="outline" className="text-xs">
                                      {tag.replace(/_/g, " ")}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                            </div>
                            <div className="flex gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => openEditDialog(procedure)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDeleteProcedure(procedure.id)}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </div>
                          {index < procedures.length - 1 && (
                            <div className="flex justify-center py-2">
                              <ArrowDown className="h-5 w-5 text-muted-foreground" />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>

        {/* Add/Edit Dialog */}
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle>{editingProcedure ? "Edit Step" : "Add New Step"}</DialogTitle>
              <DialogDescription>
                Add a step to the {selectedType.replace(/_/g, " ")} procedure for {STATES.find(s => s.code === selectedState)?.name}
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh] pr-4">
              <div className="space-y-4">
                {/* Section 1: Basic Info */}
                <Collapsible open={openSections.basic} onOpenChange={() => toggleSection('basic')}>
                  <CollapsibleTrigger className="flex items-center gap-2 w-full p-2 rounded hover:bg-muted">
                    {openSections.basic ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    <span className="font-medium">Basic Information</span>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-4 pt-2 pl-6">
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <Label>Step Number *</Label>
                        <Input
                          type="number"
                          min={1}
                          value={formData.step_number}
                          onChange={(e) => setFormData({ ...formData, step_number: parseInt(e.target.value) || 1 })}
                        />
                      </div>
                      <div>
                        <Label>Performed By</Label>
                        <Select value={formData.performed_by} onValueChange={(v) => setFormData({ ...formData, performed_by: v })}>
                          <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                          <SelectContent>
                            {PERFORMED_BY_OPTIONS.map(opt => (
                              <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Step Type</Label>
                        <Select value={formData.step_type} onValueChange={(v) => setFormData({ ...formData, step_type: v })}>
                          <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                          <SelectContent>
                            {STEP_TYPE_OPTIONS.map(opt => (
                              <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={formData.is_mandatory}
                        onCheckedChange={(v) => setFormData({ ...formData, is_mandatory: v })}
                      />
                      <Label>Mandatory Step</Label>
                    </div>
                    <div>
                      <Label>Step Name *</Label>
                      <Input
                        placeholder="e.g., Prepare Writ of Garnishment"
                        value={formData.step_name}
                        onChange={(e) => setFormData({ ...formData, step_name: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>Step Description</Label>
                      <Textarea
                        placeholder="Detailed instructions for this step..."
                        value={formData.step_description}
                        onChange={(e) => setFormData({ ...formData, step_description: e.target.value })}
                        rows={3}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Timing Requirements</Label>
                        <Input
                          placeholder="e.g., Within 10 days of judgment"
                          value={formData.timing_requirements}
                          onChange={(e) => setFormData({ ...formData, timing_requirements: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label>Statutory Basis</Label>
                        <Input
                          placeholder="e.g., Minn. Stat. 571.71"
                          value={formData.statutory_basis}
                          onChange={(e) => setFormData({ ...formData, statutory_basis: e.target.value })}
                        />
                      </div>
                    </div>
                    {/* Tags */}
                    <div>
                      <Label>Tags (for path/sub-type filtering)</Label>
                      <div className="flex flex-wrap gap-2 mt-2 mb-2">
                        {formData.tags.map(tag => (
                          <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                            {tag.replace(/_/g, " ")}
                            <X className="h-3 w-3 cursor-pointer" onClick={() => removeTag(tag)} />
                          </Badge>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Add custom tag..."
                          value={tagInput}
                          onChange={(e) => setTagInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addTag(tagInput);
                            }
                          }}
                        />
                        <Button type="button" variant="outline" size="sm" onClick={() => addTag(tagInput)} disabled={!tagInput.trim()}>
                          <Tag className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {COMMON_TAGS.filter(t => !formData.tags.includes(t)).slice(0, 12).map(tag => (
                          <Badge key={tag} variant="outline" className="cursor-pointer text-xs" onClick={() => addTag(tag)}>
                            + {tag.replace(/_/g, " ")}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </CollapsibleContent>
                </Collapsible>

                {/* Section 2: Court Interaction */}
                <Collapsible open={openSections.court} onOpenChange={() => toggleSection('court')}>
                  <CollapsibleTrigger className="flex items-center gap-2 w-full p-2 rounded hover:bg-muted">
                    {openSections.court ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    <Building2 className="h-4 w-4" />
                    <span className="font-medium">Court Interaction</span>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-4 pt-2 pl-6">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={formData.requires_court_filing}
                        onCheckedChange={(v) => setFormData({ ...formData, requires_court_filing: v })}
                      />
                      <Label>Requires Court Filing</Label>
                    </div>
                    {formData.requires_court_filing && (
                      <>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label>Filing Method</Label>
                            <Select value={formData.filing_method} onValueChange={(v) => setFormData({ ...formData, filing_method: v })}>
                              <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                              <SelectContent>
                                {FILING_METHOD_OPTIONS.map(opt => (
                                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label>Court Processing Time</Label>
                            <Input
                              placeholder="e.g., 3-5 business days"
                              value={formData.court_processing_time}
                              onChange={(e) => setFormData({ ...formData, court_processing_time: e.target.value })}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label>Court Returns</Label>
                            <Select value={formData.court_returns} onValueChange={(v) => setFormData({ ...formData, court_returns: v })}>
                              <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                              <SelectContent>
                                {COURT_RETURNS_OPTIONS.map(opt => (
                                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label>Return Method</Label>
                            <Select value={formData.court_return_method} onValueChange={(v) => setFormData({ ...formData, court_return_method: v })}>
                              <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                              <SelectContent>
                                {FILING_METHOD_OPTIONS.map(opt => (
                                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </>
                    )}
                  </CollapsibleContent>
                </Collapsible>

                {/* Section 3: Blocking Conditions */}
                <Collapsible open={openSections.blocking} onOpenChange={() => toggleSection('blocking')}>
                  <CollapsibleTrigger className="flex items-center gap-2 w-full p-2 rounded hover:bg-muted">
                    {openSections.blocking ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    <Clock className="h-4 w-4" />
                    <span className="font-medium">Blocking Conditions</span>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-4 pt-2 pl-6">
                    <div>
                      <Label>Blocked Until (description)</Label>
                      <Input
                        placeholder="e.g., Writ of Execution received from court"
                        value={formData.blocked_until}
                        onChange={(e) => setFormData({ ...formData, blocked_until: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Blocking Event Type</Label>
                        <Select value={formData.blocking_event_type} onValueChange={(v) => setFormData({ ...formData, blocking_event_type: v })}>
                          <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                          <SelectContent>
                            {BLOCKING_EVENT_OPTIONS.map(opt => (
                              <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Wait Days (if time-based)</Label>
                        <Input
                          type="number"
                          min={0}
                          value={formData.blocking_days}
                          onChange={(e) => setFormData({ ...formData, blocking_days: parseInt(e.target.value) || 0 })}
                        />
                      </div>
                    </div>
                  </CollapsibleContent>
                </Collapsible>

                {/* Section 4: Debtor Notification */}
                <Collapsible open={openSections.debtor} onOpenChange={() => toggleSection('debtor')}>
                  <CollapsibleTrigger className="flex items-center gap-2 w-full p-2 rounded hover:bg-muted">
                    {openSections.debtor ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    <Bell className="h-4 w-4" />
                    <span className="font-medium">Debtor Notification</span>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-4 pt-2 pl-6">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={formData.requires_debtor_notice}
                        onCheckedChange={(v) => setFormData({ ...formData, requires_debtor_notice: v })}
                      />
                      <Label>Requires Debtor Notice</Label>
                    </div>
                    {formData.requires_debtor_notice && (
                      <>
                        <div className="grid grid-cols-3 gap-4">
                          <div>
                            <Label>Notice Type</Label>
                            <Select value={formData.notice_type} onValueChange={(v) => setFormData({ ...formData, notice_type: v })}>
                              <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                              <SelectContent>
                                {NOTICE_TYPE_OPTIONS.map(opt => (
                                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label>Timing</Label>
                            <Select value={formData.notice_timing} onValueChange={(v) => setFormData({ ...formData, notice_timing: v })}>
                              <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="before">Before this step</SelectItem>
                                <SelectItem value="during">During this step</SelectItem>
                                <SelectItem value="after">After this step</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label>Wait Days After Notice</Label>
                            <Input
                              type="number"
                              min={0}
                              value={formData.notice_wait_days}
                              onChange={(e) => setFormData({ ...formData, notice_wait_days: parseInt(e.target.value) || 0 })}
                            />
                          </div>
                        </div>
                        <div>
                          <Label>What Debtor Can Do</Label>
                          <Input
                            placeholder="e.g., Claim exemptions, request hearing"
                            value={formData.debtor_can_respond}
                            onChange={(e) => setFormData({ ...formData, debtor_can_respond: e.target.value })}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label>If Debtor Responds</Label>
                            <Textarea
                              placeholder="What happens if debtor responds..."
                              value={formData.if_debtor_responds}
                              onChange={(e) => setFormData({ ...formData, if_debtor_responds: e.target.value })}
                              rows={2}
                            />
                          </div>
                          <div>
                            <Label>If Debtor Silent</Label>
                            <Textarea
                              placeholder="What happens if debtor doesn't respond..."
                              value={formData.if_debtor_silent}
                              onChange={(e) => setFormData({ ...formData, if_debtor_silent: e.target.value })}
                              rows={2}
                            />
                          </div>
                        </div>
                      </>
                    )}
                  </CollapsibleContent>
                </Collapsible>

                {/* Section 5: Fees */}
                <Collapsible open={openSections.fees} onOpenChange={() => toggleSection('fees')}>
                  <CollapsibleTrigger className="flex items-center gap-2 w-full p-2 rounded hover:bg-muted">
                    {openSections.fees ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    <DollarSign className="h-4 w-4" />
                    <span className="font-medium">Fees</span>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-4 pt-2 pl-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Court Fee Amount ($)</Label>
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          value={formData.court_fee_amount}
                          onChange={(e) => setFormData({ ...formData, court_fee_amount: parseFloat(e.target.value) || 0 })}
                        />
                      </div>
                      <div>
                        <Label>Court Fee Description</Label>
                        <Input
                          placeholder="e.g., Writ issuance fee"
                          value={formData.court_fee_description}
                          onChange={(e) => setFormData({ ...formData, court_fee_description: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Sheriff Fee Amount ($)</Label>
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          value={formData.sheriff_fee_amount}
                          onChange={(e) => setFormData({ ...formData, sheriff_fee_amount: parseFloat(e.target.value) || 0 })}
                        />
                      </div>
                      <div>
                        <Label>Sheriff Fee Description</Label>
                        <Input
                          placeholder="e.g., Service fee, deposit"
                          value={formData.sheriff_fee_description}
                          onChange={(e) => setFormData({ ...formData, sheriff_fee_description: e.target.value })}
                        />
                      </div>
                    </div>
                  </CollapsibleContent>
                </Collapsible>

                {/* Section 6: Document Generation */}
                <Collapsible open={openSections.documents} onOpenChange={() => toggleSection('documents')}>
                  <CollapsibleTrigger className="flex items-center gap-2 w-full p-2 rounded hover:bg-muted">
                    {openSections.documents ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    <FileText className="h-4 w-4" />
                    <span className="font-medium">Document Generation</span>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-4 pt-2 pl-6">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={formData.requires_generated_document}
                        onCheckedChange={(v) => setFormData({ ...formData, requires_generated_document: v })}
                      />
                      <Label>Requires AI-Generated Document</Label>
                    </div>
                    {formData.requires_generated_document && (
                      <div>
                        <Label>Document Types Needed</Label>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {GENERATED_DOC_OPTIONS.map(opt => (
                            <Badge
                              key={opt.value}
                              variant={formData.generated_document_types.includes(opt.value) ? "default" : "outline"}
                              className="cursor-pointer"
                              onClick={() => toggleGeneratedDocType(opt.value)}
                            >
                              {formData.generated_document_types.includes(opt.value) ? "✓ " : "+ "}
                              {opt.label}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </CollapsibleContent>
                </Collapsible>

                {/* Section 7: Tips & Variations */}
                <Collapsible open={openSections.tips} onOpenChange={() => toggleSection('tips')}>
                  <CollapsibleTrigger className="flex items-center gap-2 w-full p-2 rounded hover:bg-muted">
                    {openSections.tips ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    <Lightbulb className="h-4 w-4" />
                    <span className="font-medium">Tips & Variations</span>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-4 pt-2 pl-6">
                    <div>
                      <Label>Notes</Label>
                      <Textarea
                        placeholder="Any additional notes..."
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        rows={2}
                      />
                    </div>
                    <div>
                      <Label>Common Mistakes</Label>
                      <Textarea
                        placeholder="Common errors staff should avoid..."
                        value={formData.common_mistakes}
                        onChange={(e) => setFormData({ ...formData, common_mistakes: e.target.value })}
                        rows={2}
                      />
                    </div>
                    <div>
                      <Label>Tips</Label>
                      <Textarea
                        placeholder="Pro tips for efficiency..."
                        value={formData.tips}
                        onChange={(e) => setFormData({ ...formData, tips: e.target.value })}
                        rows={2}
                      />
                    </div>
                    <div>
                      <Label>County Variations</Label>
                      <Textarea
                        placeholder="County-specific differences..."
                        value={formData.county_variations}
                        onChange={(e) => setFormData({ ...formData, county_variations: e.target.value })}
                        rows={2}
                      />
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </div>
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveProcedure}>
                {editingProcedure ? "Save Changes" : "Add Step"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Bulk Import Dialog */}
        <Dialog open={showBulkImportDialog} onOpenChange={setShowBulkImportDialog}>
          <DialogContent className="max-w-2xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Bulk Import Procedures
              </DialogTitle>
              <DialogDescription>
                Paste JSON from ChatGPT to import multiple procedure steps at once.
                The data will be imported for {STATES.find(s => s.code === selectedState)?.name} - {selectedType.replace(/_/g, " ")}.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label>JSON Data</Label>
                <Textarea
                  value={bulkImportJson}
                  onChange={(e) => setBulkImportJson(e.target.value)}
                  placeholder={`Paste JSON array here, e.g.:
[
  {
    "track": "track_1",
    "step_number": 0,
    "step_name": "Step Name",
    "step_description": "Description...",
    "performed_by": "creditor",
    "step_type": "preparation",
    ...
  }
]`}
                  rows={12}
                  className="font-mono text-sm"
                />
              </div>
              <div className="text-sm text-muted-foreground">
                <p className="font-medium mb-1">Expected fields:</p>
                <p>step_number, step_name, step_description, performed_by, step_type, requires_court_filing, 
                filing_method, blocked_until, blocking_days, requires_debtor_notice, notice_wait_days, 
                court_fee_amount, sheriff_fee_amount, requires_generated_document, generated_document_types, etc.</p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowBulkImportDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleBulkImport} disabled={bulkImporting}>
                {bulkImporting ? (
                  <>
                    <Clock className="h-4 w-4 mr-2 animate-spin" />
                    Importing...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Import Procedures
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
