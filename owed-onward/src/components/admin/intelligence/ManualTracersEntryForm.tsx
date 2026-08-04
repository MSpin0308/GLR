import { useState, useCallback, useEffect } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { 
  Loader2, Plus, Trash2, MapPin, Phone, Mail, Building2, 
  Users, Car, CreditCard, FileText, Scale, AlertTriangle 
} from "lucide-react";
import type { 
  SimpleTracersFormData as TracersFormData, 
  SimpleAddressFormEntry as AddressFormEntry, 
  SimplePhoneFormEntry as PhoneFormEntry, 
  SimpleEmailFormEntry as EmailFormEntry, 
  SimpleEmployerFormEntry as EmployerFormEntry, 
  SimpleRelativeFormEntry as RelativeFormEntry, 
  SimpleVehicleFormEntry as VehicleFormEntry,
  SimplePropertyFormEntry as PropertyFormEntry,
  SimpleBankingFormEntry as BankingFormEntry,
  SimpleLegalFormEntry as LegalFormEntry
} from "@/types/tracers_types";
import { normalizePhone, normalizeState, normalizeDate } from "@/lib/tracersValidation";

// Tracers catalog item ID (fetched dynamically)
const TRACERS_CATALOG_NAME = "Tracers Search";

interface ManualTracersEntryFormProps {
  caseId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Default empty entries for each type
const createEmptyAddress = (): AddressFormEntry => ({
  fullAddress: "",
  city: "",
  state: "",
  zip: "",
  addressType: "residential",
  isCurrent: false,
  dateFirst: "",
  dateLast: ""
});

const createEmptyPhone = (): PhoneFormEntry => ({
  number: "",
  phoneType: "unknown",
  isCurrent: false,
  carrier: ""
});

const createEmptyEmail = (): EmailFormEntry => ({
  email: "",
  isCurrent: false
});

const createEmptyEmployer = (): EmployerFormEntry => ({
  employerName: "",
  jobTitle: "",
  address: "",
  phone: "",
  startDate: "",
  endDate: "",
  isCurrent: false,
  salary: "",
  payFrequency: "unknown"
});

const createEmptyRelative = (): RelativeFormEntry => ({
  name: "",
  relationship: "unknown",
  address: "",
  phone: ""
});

const createEmptyVehicle = (): VehicleFormEntry => ({
  year: "",
  make: "",
  model: "",
  color: "",
  vin: "",
  plate: "",
  plateState: ""
});

const createEmptyProperty = (): PropertyFormEntry => ({
  address: "",
  propertyType: "unknown",
  ownershipStatus: "unknown",
  assessedValue: "",
  marketValue: ""
});

const createEmptyBanking = (): BankingFormEntry => ({
  bankName: "",
  accountType: "unknown",
  accountLast4: "",
  routingNumber: "",
  branchAddress: ""
});

const createEmptyLegal = (): LegalFormEntry => ({
  caseNumber: "",
  caseType: "civil",
  courtName: "",
  filingDate: "",
  status: "",
  amount: ""
});

// Initial form state
const createInitialFormData = (): TracersFormData => ({
  searchCost: 0,
  searchDate: new Date().toISOString().split('T')[0],
  searchType: "comprehensive",
  addresses: [createEmptyAddress()],
  phones: [createEmptyPhone()],
  emails: [createEmptyEmail()],
  employers: [createEmptyEmployer()],
  relatives: [createEmptyRelative()],
  vehicles: [createEmptyVehicle()],
  properties: [],
  banking: [],
  legalRecords: [],
  notes: ""
});

export function ManualTracersEntryForm({ caseId, open, onOpenChange }: ManualTracersEntryFormProps) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<TracersFormData>(createInitialFormData);
  const [activeTab, setActiveTab] = useState("addresses");
  const [previousScore, setPreviousScore] = useState<number | null>(null);

  // Fetch current composite score before saving
  const { data: verificationScore } = useQuery({
    queryKey: ["verification-score-pre", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_verification_scores")
        .select("composite_score")
        .eq("case_id", caseId)
        .maybeSingle();
      if (error) throw error;
      return data?.composite_score || 0;
    },
    enabled: open && !!caseId,
  });

  // Store previous score when dialog opens
  useEffect(() => {
    if (open && verificationScore !== undefined) {
      setPreviousScore(verificationScore);
    }
  }, [open, verificationScore]);

  // Fetch cost catalog item for Tracers
  const { data: tracersCatalog } = useQuery({
    queryKey: ["cost-catalog-tracers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cost_catalog")
        .select("id, name, our_cost_cents, bill_to_debtor_cents, default_amount_cents, cost_type")
        .eq("name", TRACERS_CATALOG_NAME)
        .single();
      if (error) {
        console.warn("Tracers catalog item not found:", error);
        return null;
      }
      return data;
    },
    enabled: open,
  });

  // Set default cost from catalog when it loads
  useEffect(() => {
    if (tracersCatalog && formData.searchCost === 0) {
      const defaultCost = (tracersCatalog.our_cost_cents || tracersCatalog.default_amount_cents || 0) / 100;
      setFormData(prev => ({ ...prev, searchCost: defaultCost }));
    }
  }, [tracersCatalog]);

  // Generic updater for array fields
  const updateArrayField = useCallback(<T,>(
    field: keyof TracersFormData,
    index: number,
    key: keyof T,
    value: any
  ) => {
    setFormData(prev => {
      const arr = [...(prev[field] as T[])];
      arr[index] = { ...arr[index], [key]: value };
      return { ...prev, [field]: arr };
    });
  }, []);

  // Add new entry to array field
  const addEntry = useCallback((field: keyof TracersFormData, creator: () => any) => {
    setFormData(prev => ({
      ...prev,
      [field]: [...(prev[field] as any[]), creator()]
    }));
  }, []);

  // Remove entry from array field
  const removeEntry = useCallback((field: keyof TracersFormData, index: number) => {
    setFormData(prev => {
      const arr = [...(prev[field] as any[])];
      if (arr.length > 1) {
        arr.splice(index, 1);
        return { ...prev, [field]: arr };
      }
      return prev;
    });
  }, []);

  // Count filled entries
  const countFilledEntries = useCallback((entries: any[], requiredField: string): number => {
    return entries.filter(e => e[requiredField]?.trim()).length;
  }, []);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const allInserts: any[] = [];
      let totalLeads = 0;

      // Process addresses
      formData.addresses.forEach(addr => {
        if (!addr.fullAddress?.trim() && !addr.city?.trim()) return;
        allInserts.push({
          case_id: caseId,
          lead_type: 'address',
          source: 'manual_tracers',
          confidence_score: 0.85,
          status: 'pending',
          data: {
            full_address: addr.fullAddress?.trim(),
            city: addr.city?.trim(),
            state: normalizeState(addr.state),
            zip: addr.zip?.trim(),
            address_type: addr.addressType,
            is_current: addr.isCurrent,
            date_first_seen: normalizeDate(addr.dateFirst),
            date_last_seen: normalizeDate(addr.dateLast),
            source: 'tracers'
          }
        });
        totalLeads++;
      });

      // Process phones
      formData.phones.forEach(phone => {
        if (!phone.number?.trim()) return;
        allInserts.push({
          case_id: caseId,
          lead_type: 'phone',
          source: 'manual_tracers',
          confidence_score: 0.80,
          status: 'pending',
          data: {
            phone_number: normalizePhone(phone.number),
            phone_type: phone.phoneType,
            is_current: phone.isCurrent,
            carrier: phone.carrier?.trim() || null,
            source: 'tracers'
          }
        });
        totalLeads++;
      });

      // Process emails
      formData.emails.forEach(email => {
        if (!email.email?.trim()) return;
        allInserts.push({
          case_id: caseId,
          lead_type: 'email',
          source: 'manual_tracers',
          confidence_score: 0.80,
          status: 'pending',
          data: {
            email: email.email?.trim().toLowerCase(),
            is_current: email.isCurrent,
            source: 'tracers'
          }
        });
        totalLeads++;
      });

      // Process employers
      formData.employers.forEach(emp => {
        if (!emp.employerName?.trim()) return;
        allInserts.push({
          case_id: caseId,
          lead_type: 'employment',
          source: 'manual_tracers',
          confidence_score: 0.75,
          status: 'pending',
          data: {
            employer_name: emp.employerName?.trim(),
            job_title: emp.jobTitle?.trim() || null,
            address: emp.address?.trim() || null,
            phone: normalizePhone(emp.phone) || null,
            start_date: normalizeDate(emp.startDate),
            end_date: normalizeDate(emp.endDate),
            is_current: emp.isCurrent,
            salary: emp.salary ? parseFloat(emp.salary.replace(/[^0-9.]/g, '')) : null,
            pay_frequency: emp.payFrequency,
            source: 'tracers'
          }
        });
        totalLeads++;
      });

      // Process relatives/associates
      formData.relatives.forEach(rel => {
        if (!rel.name?.trim()) return;
        allInserts.push({
          case_id: caseId,
          lead_type: 'associate',
          source: 'manual_tracers',
          confidence_score: 0.70,
          status: 'pending',
          data: {
            name: rel.name?.trim(),
            relationship: rel.relationship,
            address: rel.address?.trim() || null,
            phone: normalizePhone(rel.phone) || null,
            source: 'tracers'
          }
        });
        totalLeads++;
      });

      // Process vehicles
      formData.vehicles.forEach(veh => {
        if (!veh.make?.trim() && !veh.vin?.trim()) return;
        allInserts.push({
          case_id: caseId,
          lead_type: 'vehicle',
          source: 'manual_tracers',
          confidence_score: 0.75,
          status: 'pending',
          data: {
            year: veh.year?.trim() || null,
            make: veh.make?.trim() || null,
            model: veh.model?.trim() || null,
            color: veh.color?.trim() || null,
            vin: veh.vin?.trim().toUpperCase() || null,
            plate: veh.plate?.trim().toUpperCase() || null,
            plate_state: normalizeState(veh.plateState),
            source: 'tracers'
          }
        });
        totalLeads++;
      });

      // Process properties
      formData.properties.forEach(prop => {
        if (!prop.address?.trim()) return;
        allInserts.push({
          case_id: caseId,
          lead_type: 'property',
          source: 'manual_tracers',
          confidence_score: 0.80,
          status: 'pending',
          data: {
            address: prop.address?.trim(),
            property_type: prop.propertyType,
            ownership_status: prop.ownershipStatus,
            assessed_value: prop.assessedValue ? parseFloat(prop.assessedValue.replace(/[^0-9.]/g, '')) : null,
            market_value: prop.marketValue ? parseFloat(prop.marketValue.replace(/[^0-9.]/g, '')) : null,
            source: 'tracers'
          }
        });
        totalLeads++;
      });

      // Process banking
      formData.banking.forEach(bank => {
        if (!bank.bankName?.trim()) return;
        allInserts.push({
          case_id: caseId,
          lead_type: 'banking',
          source: 'manual_tracers',
          confidence_score: 0.70,
          status: 'pending',
          data: {
            bank_name: bank.bankName?.trim(),
            account_type: bank.accountType,
            account_last4: bank.accountLast4?.trim() || null,
            routing_number: bank.routingNumber?.trim() || null,
            branch_address: bank.branchAddress?.trim() || null,
            source: 'tracers'
          }
        });
        totalLeads++;
      });

      // Process legal records
      formData.legalRecords.forEach(legal => {
        if (!legal.caseNumber?.trim()) return;
        allInserts.push({
          case_id: caseId,
          lead_type: legal.caseType === 'bankruptcy' ? 'bankruptcy' : 'civil_record',
          source: 'manual_tracers',
          confidence_score: 0.85,
          status: 'pending',
          data: {
            case_number: legal.caseNumber?.trim(),
            case_type: legal.caseType,
            court_name: legal.courtName?.trim() || null,
            filing_date: normalizeDate(legal.filingDate),
            status: legal.status?.trim() || null,
            amount: legal.amount ? parseFloat(legal.amount.replace(/[^0-9.]/g, '')) : null,
            source: 'tracers'
          }
        });
        totalLeads++;
      });

      // Create trace_run record
      const { data: traceRun, error: traceError } = await supabase
        .from('trace_runs')
        .insert([{
          case_id: caseId,
          provider: 'tracers',
          search_type: formData.searchType,
          status: 'completed',
          cost_cents: Math.round(formData.searchCost * 100),
          leads_created_count: totalLeads,
          search_params: { search_date: formData.searchDate, notes: formData.notes } as any,
          raw_payload: { manual_entry: true, form_data: formData } as any
        }])
        .select('id')
        .single();

      if (traceError) throw traceError;

      // Add trace_run_id to all inserts
      const insertsWithTraceRun = allInserts.map(insert => ({
        ...insert,
        trace_run_id: traceRun?.id
      }));

      // Batch insert all leads
      if (insertsWithTraceRun.length > 0) {
        const { error } = await supabase.from('debtor_intelligence_leads').insert(insertsWithTraceRun);
        if (error) throw error;
      }

      // Save cost if > 0 - linked to cost_catalog
      if (formData.searchCost > 0) {
        // First try to get the catalog ID
        let catalogId = null;
        const { data: catalogItem } = await supabase
          .from("cost_catalog")
          .select("id")
          .eq("name", TRACERS_CATALOG_NAME)
          .single();
        if (catalogItem) catalogId = catalogItem.id;

        await supabase.from('case_costs').insert([{
          case_id: caseId,
          vendor: 'Tracers.com',
          cost_type: 'skip_trace',
          description: `Tracers.com ${formData.searchType} search (${totalLeads} leads)${formData.notes ? `: ${formData.notes}` : ''}`,
          amount: formData.searchCost,
          billable_to_client: false,
          billable_to_debtor: true,
          cost_recovery_type: 'recoverable',
          billable_category: 'database_search',
          cost_catalog_id: catalogId,
        }]);
      }

      // Log activity
      await supabase.from('case_activities').insert({
        case_id: caseId,
        activity_type: 'IntelligenceGathered',
        description: `Tracers.com results: ${totalLeads} leads entered (Cost: $${formData.searchCost.toFixed(2)})`,
        performed_at: new Date().toISOString()
      });

      return { totalLeads, traceRunId: traceRun?.id };
    },
    onSuccess: async (data) => {
      queryClient.invalidateQueries({ queryKey: ["intelligence-leads", caseId] });
      queryClient.invalidateQueries({ queryKey: ["trace-runs", caseId] });
      queryClient.invalidateQueries({ queryKey: ["case-costs", caseId] });
      queryClient.invalidateQueries({ queryKey: ["verification-score", caseId] });
      queryClient.invalidateQueries({ queryKey: ["debtor-latest-snapshot", caseId] });
      
      // Fetch updated score for feedback toast
      const { data: newScoreData } = await supabase
        .from("debtor_verification_scores")
        .select("composite_score")
        .eq("case_id", caseId)
        .maybeSingle();
      
      const newScore = newScoreData?.composite_score || 0;
      const scoreDiff = previousScore !== null ? newScore - previousScore : 0;
      
      if (scoreDiff > 0) {
        toast.success(
          `Saved ${data?.totalLeads || 0} leads from Tracers.com. Score updated: ${previousScore}% → ${newScore}% (+${scoreDiff}%)`,
          { duration: 5000 }
        );
      } else {
        toast.success(`Saved ${data?.totalLeads || 0} leads from Tracers.com`);
      }
      
      onOpenChange(false);
      setFormData(createInitialFormData());
      setActiveTab("addresses");
      setPreviousScore(null);
    },
    onError: (error: Error) => {
      toast.error(`Failed to save results: ${error.message}`);
    }
  });

  // Calculate totals for badge display
  const addressCount = countFilledEntries(formData.addresses, 'fullAddress');
  const phoneCount = countFilledEntries(formData.phones, 'number');
  const emailCount = countFilledEntries(formData.emails, 'email');
  const employerCount = countFilledEntries(formData.employers, 'employerName');
  const relativeCount = countFilledEntries(formData.relatives, 'name');
  const vehicleCount = countFilledEntries(formData.vehicles, 'make');
  const propertyCount = countFilledEntries(formData.properties, 'address');
  const bankingCount = countFilledEntries(formData.banking, 'bankName');
  const legalCount = countFilledEntries(formData.legalRecords, 'caseNumber');
  const totalCount = addressCount + phoneCount + emailCount + employerCount + relativeCount + vehicleCount + propertyCount + bankingCount + legalCount;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Manual Tracers.com Entry
            {totalCount > 0 && (
              <Badge variant="secondary">{totalCount} leads</Badge>
            )}
          </DialogTitle>
          <DialogDescription>
            Enter skip-trace results from Tracers.com. All fields are normalized automatically.
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex-1 overflow-y-auto space-y-4 pr-2">
          {/* Search metadata */}
          <Card>
            <CardHeader className="py-3">
              <CardTitle className="text-sm font-medium">Search Details</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label className="text-xs">Search Cost ($)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.searchCost || ""}
                  onChange={(e) => setFormData(prev => ({ ...prev, searchCost: parseFloat(e.target.value) || 0 }))}
                  placeholder="0.00"
                  className="h-8"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Search Date</Label>
                <Input
                  type="date"
                  value={formData.searchDate}
                  onChange={(e) => setFormData(prev => ({ ...prev, searchDate: e.target.value }))}
                  className="h-8"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Search Type</Label>
                <Select 
                  value={formData.searchType} 
                  onValueChange={(v) => setFormData(prev => ({ ...prev, searchType: v as any }))}
                >
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="comprehensive">Comprehensive</SelectItem>
                    <SelectItem value="address_only">Address Only</SelectItem>
                    <SelectItem value="employment_only">Employment Only</SelectItem>
                    <SelectItem value="asset_search">Asset Search</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Tabbed data entry */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="w-full grid grid-cols-5 lg:grid-cols-9 h-auto">
              <TabsTrigger value="addresses" className="text-xs gap-1 py-1.5">
                <MapPin className="h-3 w-3" />
                <span className="hidden sm:inline">Addr</span>
                {addressCount > 0 && <Badge variant="secondary" className="h-4 px-1 text-[10px]">{addressCount}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="phones" className="text-xs gap-1 py-1.5">
                <Phone className="h-3 w-3" />
                <span className="hidden sm:inline">Phone</span>
                {phoneCount > 0 && <Badge variant="secondary" className="h-4 px-1 text-[10px]">{phoneCount}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="emails" className="text-xs gap-1 py-1.5">
                <Mail className="h-3 w-3" />
                <span className="hidden sm:inline">Email</span>
                {emailCount > 0 && <Badge variant="secondary" className="h-4 px-1 text-[10px]">{emailCount}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="employers" className="text-xs gap-1 py-1.5">
                <Building2 className="h-3 w-3" />
                <span className="hidden sm:inline">Emp</span>
                {employerCount > 0 && <Badge variant="secondary" className="h-4 px-1 text-[10px]">{employerCount}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="relatives" className="text-xs gap-1 py-1.5">
                <Users className="h-3 w-3" />
                <span className="hidden sm:inline">Rel</span>
                {relativeCount > 0 && <Badge variant="secondary" className="h-4 px-1 text-[10px]">{relativeCount}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="vehicles" className="text-xs gap-1 py-1.5">
                <Car className="h-3 w-3" />
                <span className="hidden sm:inline">Veh</span>
                {vehicleCount > 0 && <Badge variant="secondary" className="h-4 px-1 text-[10px]">{vehicleCount}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="properties" className="text-xs gap-1 py-1.5">
                <FileText className="h-3 w-3" />
                <span className="hidden sm:inline">Prop</span>
                {propertyCount > 0 && <Badge variant="secondary" className="h-4 px-1 text-[10px]">{propertyCount}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="banking" className="text-xs gap-1 py-1.5">
                <CreditCard className="h-3 w-3" />
                <span className="hidden sm:inline">Bank</span>
                {bankingCount > 0 && <Badge variant="secondary" className="h-4 px-1 text-[10px]">{bankingCount}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="legal" className="text-xs gap-1 py-1.5">
                <Scale className="h-3 w-3" />
                <span className="hidden sm:inline">Legal</span>
                {legalCount > 0 && <Badge variant="secondary" className="h-4 px-1 text-[10px]">{legalCount}</Badge>}
              </TabsTrigger>
            </TabsList>

            {/* Addresses Tab */}
            <TabsContent value="addresses" className="space-y-3 mt-3">
              {formData.addresses.map((addr, idx) => (
                <Card key={idx} className="relative">
                  <CardContent className="pt-4 pb-3 space-y-3">
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex-1 space-y-1">
                        <Label className="text-xs">Full Address</Label>
                        <Input
                          value={addr.fullAddress}
                          onChange={(e) => updateArrayField<AddressFormEntry>('addresses', idx, 'fullAddress', e.target.value)}
                          placeholder="123 Main St, Apt 4B"
                          className="h-8"
                        />
                      </div>
                      {formData.addresses.length > 1 && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => removeEntry('addresses', idx)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs">City</Label>
                        <Input
                          value={addr.city}
                          onChange={(e) => updateArrayField<AddressFormEntry>('addresses', idx, 'city', e.target.value)}
                          placeholder="City"
                          className="h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">State</Label>
                        <Input
                          value={addr.state}
                          onChange={(e) => updateArrayField<AddressFormEntry>('addresses', idx, 'state', e.target.value)}
                          placeholder="ST"
                          maxLength={2}
                          className="h-8 uppercase"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">ZIP</Label>
                        <Input
                          value={addr.zip}
                          onChange={(e) => updateArrayField<AddressFormEntry>('addresses', idx, 'zip', e.target.value)}
                          placeholder="12345"
                          className="h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Type</Label>
                        <Select 
                          value={addr.addressType} 
                          onValueChange={(v) => updateArrayField<AddressFormEntry>('addresses', idx, 'addressType', v)}
                        >
                          <SelectTrigger className="h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="residential">Residential</SelectItem>
                            <SelectItem value="business">Business</SelectItem>
                            <SelectItem value="mailing">Mailing</SelectItem>
                            <SelectItem value="po_box">PO Box</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Date First Seen</Label>
                        <Input
                          type="date"
                          value={addr.dateFirst}
                          onChange={(e) => updateArrayField<AddressFormEntry>('addresses', idx, 'dateFirst', e.target.value)}
                          className="h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Date Last Seen</Label>
                        <Input
                          type="date"
                          value={addr.dateLast}
                          onChange={(e) => updateArrayField<AddressFormEntry>('addresses', idx, 'dateLast', e.target.value)}
                          className="h-8"
                        />
                      </div>
                      <div className="flex items-end pb-1">
                        <div className="flex items-center gap-2">
                          <Checkbox
                            id={`addr-current-${idx}`}
                            checked={addr.isCurrent}
                            onCheckedChange={(checked) => updateArrayField<AddressFormEntry>('addresses', idx, 'isCurrent', !!checked)}
                          />
                          <Label htmlFor={`addr-current-${idx}`} className="text-xs">Current Address</Label>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => addEntry('addresses', createEmptyAddress)}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-1" /> Add Address
              </Button>
            </TabsContent>

            {/* Phones Tab */}
            <TabsContent value="phones" className="space-y-3 mt-3">
              {formData.phones.map((phone, idx) => (
                <Card key={idx} className="relative">
                  <CardContent className="pt-4 pb-3">
                    <div className="grid grid-cols-5 gap-2 items-end">
                      <div className="col-span-2 space-y-1">
                        <Label className="text-xs">Phone Number</Label>
                        <Input
                          value={phone.number}
                          onChange={(e) => updateArrayField<PhoneFormEntry>('phones', idx, 'number', e.target.value)}
                          placeholder="(555) 123-4567"
                          className="h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Type</Label>
                        <Select 
                          value={phone.phoneType} 
                          onValueChange={(v) => updateArrayField<PhoneFormEntry>('phones', idx, 'phoneType', v)}
                        >
                          <SelectTrigger className="h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="mobile">Mobile</SelectItem>
                            <SelectItem value="landline">Landline</SelectItem>
                            <SelectItem value="voip">VoIP</SelectItem>
                            <SelectItem value="work">Work</SelectItem>
                            <SelectItem value="unknown">Unknown</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Carrier</Label>
                        <Input
                          value={phone.carrier || ""}
                          onChange={(e) => updateArrayField<PhoneFormEntry>('phones', idx, 'carrier', e.target.value)}
                          placeholder="Verizon"
                          className="h-8"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1">
                          <Checkbox
                            id={`phone-current-${idx}`}
                            checked={phone.isCurrent}
                            onCheckedChange={(checked) => updateArrayField<PhoneFormEntry>('phones', idx, 'isCurrent', !!checked)}
                          />
                          <Label htmlFor={`phone-current-${idx}`} className="text-xs">Current</Label>
                        </div>
                        {formData.phones.length > 1 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-destructive"
                            onClick={() => removeEntry('phones', idx)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => addEntry('phones', createEmptyPhone)}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-1" /> Add Phone
              </Button>
            </TabsContent>

            {/* Emails Tab */}
            <TabsContent value="emails" className="space-y-3 mt-3">
              {formData.emails.map((email, idx) => (
                <Card key={idx} className="relative">
                  <CardContent className="pt-4 pb-3">
                    <div className="grid grid-cols-4 gap-2 items-end">
                      <div className="col-span-3 space-y-1">
                        <Label className="text-xs">Email Address</Label>
                        <Input
                          type="email"
                          value={email.email}
                          onChange={(e) => updateArrayField<EmailFormEntry>('emails', idx, 'email', e.target.value)}
                          placeholder="email@example.com"
                          className="h-8"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1">
                          <Checkbox
                            id={`email-current-${idx}`}
                            checked={email.isCurrent}
                            onCheckedChange={(checked) => updateArrayField<EmailFormEntry>('emails', idx, 'isCurrent', !!checked)}
                          />
                          <Label htmlFor={`email-current-${idx}`} className="text-xs">Current</Label>
                        </div>
                        {formData.emails.length > 1 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-destructive"
                            onClick={() => removeEntry('emails', idx)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => addEntry('emails', createEmptyEmail)}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-1" /> Add Email
              </Button>
            </TabsContent>

            {/* Employers Tab */}
            <TabsContent value="employers" className="space-y-3 mt-3">
              {formData.employers.map((emp, idx) => (
                <Card key={idx} className="relative">
                  <CardContent className="pt-4 pb-3 space-y-3">
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex-1 grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <Label className="text-xs">Employer Name *</Label>
                          <Input
                            value={emp.employerName}
                            onChange={(e) => updateArrayField<EmployerFormEntry>('employers', idx, 'employerName', e.target.value)}
                            placeholder="Company Name"
                            className="h-8"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Job Title</Label>
                          <Input
                            value={emp.jobTitle || ""}
                            onChange={(e) => updateArrayField<EmployerFormEntry>('employers', idx, 'jobTitle', e.target.value)}
                            placeholder="Position"
                            className="h-8"
                          />
                        </div>
                      </div>
                      {formData.employers.length > 1 && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => removeEntry('employers', idx)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Employer Address</Label>
                        <Input
                          value={emp.address || ""}
                          onChange={(e) => updateArrayField<EmployerFormEntry>('employers', idx, 'address', e.target.value)}
                          placeholder="Work location"
                          className="h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Employer Phone</Label>
                        <Input
                          value={emp.phone || ""}
                          onChange={(e) => updateArrayField<EmployerFormEntry>('employers', idx, 'phone', e.target.value)}
                          placeholder="(555) 123-4567"
                          className="h-8"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Start Date</Label>
                        <Input
                          type="date"
                          value={emp.startDate || ""}
                          onChange={(e) => updateArrayField<EmployerFormEntry>('employers', idx, 'startDate', e.target.value)}
                          className="h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">End Date</Label>
                        <Input
                          type="date"
                          value={emp.endDate || ""}
                          onChange={(e) => updateArrayField<EmployerFormEntry>('employers', idx, 'endDate', e.target.value)}
                          className="h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Salary ($)</Label>
                        <Input
                          value={emp.salary || ""}
                          onChange={(e) => updateArrayField<EmployerFormEntry>('employers', idx, 'salary', e.target.value)}
                          placeholder="50000"
                          className="h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Pay Freq</Label>
                        <Select 
                          value={emp.payFrequency || "unknown"} 
                          onValueChange={(v) => updateArrayField<EmployerFormEntry>('employers', idx, 'payFrequency', v)}
                        >
                          <SelectTrigger className="h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="weekly">Weekly</SelectItem>
                            <SelectItem value="biweekly">Bi-weekly</SelectItem>
                            <SelectItem value="semimonthly">Semi-monthly</SelectItem>
                            <SelectItem value="monthly">Monthly</SelectItem>
                            <SelectItem value="unknown">Unknown</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex items-end pb-1">
                        <div className="flex items-center gap-2">
                          <Checkbox
                            id={`emp-current-${idx}`}
                            checked={emp.isCurrent}
                            onCheckedChange={(checked) => updateArrayField<EmployerFormEntry>('employers', idx, 'isCurrent', !!checked)}
                          />
                          <Label htmlFor={`emp-current-${idx}`} className="text-xs">Current</Label>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => addEntry('employers', createEmptyEmployer)}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-1" /> Add Employer
              </Button>
            </TabsContent>

            {/* Relatives Tab */}
            <TabsContent value="relatives" className="space-y-3 mt-3">
              {formData.relatives.map((rel, idx) => (
                <Card key={idx} className="relative">
                  <CardContent className="pt-4 pb-3">
                    <div className="grid grid-cols-5 gap-2 items-end">
                      <div className="space-y-1">
                        <Label className="text-xs">Name *</Label>
                        <Input
                          value={rel.name}
                          onChange={(e) => updateArrayField<RelativeFormEntry>('relatives', idx, 'name', e.target.value)}
                          placeholder="Full Name"
                          className="h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Relationship</Label>
                        <Select 
                          value={rel.relationship} 
                          onValueChange={(v) => updateArrayField<RelativeFormEntry>('relatives', idx, 'relationship', v)}
                        >
                          <SelectTrigger className="h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="spouse">Spouse</SelectItem>
                            <SelectItem value="ex_spouse">Ex-Spouse</SelectItem>
                            <SelectItem value="parent">Parent</SelectItem>
                            <SelectItem value="sibling">Sibling</SelectItem>
                            <SelectItem value="child">Child</SelectItem>
                            <SelectItem value="roommate">Roommate</SelectItem>
                            <SelectItem value="associate">Associate</SelectItem>
                            <SelectItem value="unknown">Unknown</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Address</Label>
                        <Input
                          value={rel.address || ""}
                          onChange={(e) => updateArrayField<RelativeFormEntry>('relatives', idx, 'address', e.target.value)}
                          placeholder="Address"
                          className="h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Phone</Label>
                        <Input
                          value={rel.phone || ""}
                          onChange={(e) => updateArrayField<RelativeFormEntry>('relatives', idx, 'phone', e.target.value)}
                          placeholder="Phone"
                          className="h-8"
                        />
                      </div>
                      <div className="flex justify-end">
                        {formData.relatives.length > 1 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive"
                            onClick={() => removeEntry('relatives', idx)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => addEntry('relatives', createEmptyRelative)}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-1" /> Add Relative/Associate
              </Button>
            </TabsContent>

            {/* Vehicles Tab */}
            <TabsContent value="vehicles" className="space-y-3 mt-3">
              {formData.vehicles.map((veh, idx) => (
                <Card key={idx} className="relative">
                  <CardContent className="pt-4 pb-3 space-y-3">
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex-1 grid grid-cols-4 gap-2">
                        <div className="space-y-1">
                          <Label className="text-xs">Year</Label>
                          <Input
                            value={veh.year}
                            onChange={(e) => updateArrayField<VehicleFormEntry>('vehicles', idx, 'year', e.target.value)}
                            placeholder="2020"
                            maxLength={4}
                            className="h-8"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Make *</Label>
                          <Input
                            value={veh.make}
                            onChange={(e) => updateArrayField<VehicleFormEntry>('vehicles', idx, 'make', e.target.value)}
                            placeholder="Honda"
                            className="h-8"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Model</Label>
                          <Input
                            value={veh.model}
                            onChange={(e) => updateArrayField<VehicleFormEntry>('vehicles', idx, 'model', e.target.value)}
                            placeholder="Accord"
                            className="h-8"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Color</Label>
                          <Input
                            value={veh.color}
                            onChange={(e) => updateArrayField<VehicleFormEntry>('vehicles', idx, 'color', e.target.value)}
                            placeholder="Blue"
                            className="h-8"
                          />
                        </div>
                      </div>
                      {formData.vehicles.length > 1 && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => removeEntry('vehicles', idx)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs">VIN</Label>
                        <Input
                          value={veh.vin}
                          onChange={(e) => updateArrayField<VehicleFormEntry>('vehicles', idx, 'vin', e.target.value)}
                          placeholder="1HGBH41JXMN109186"
                          maxLength={17}
                          className="h-8 uppercase"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Plate #</Label>
                        <Input
                          value={veh.plate}
                          onChange={(e) => updateArrayField<VehicleFormEntry>('vehicles', idx, 'plate', e.target.value)}
                          placeholder="ABC1234"
                          className="h-8 uppercase"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Plate State</Label>
                        <Input
                          value={veh.plateState}
                          onChange={(e) => updateArrayField<VehicleFormEntry>('vehicles', idx, 'plateState', e.target.value)}
                          placeholder="WI"
                          maxLength={2}
                          className="h-8 uppercase"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => addEntry('vehicles', createEmptyVehicle)}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-1" /> Add Vehicle
              </Button>
            </TabsContent>

            {/* Properties Tab */}
            <TabsContent value="properties" className="space-y-3 mt-3">
              {formData.properties.length === 0 ? (
                <div className="text-center text-muted-foreground py-4 text-sm">
                  No property records added yet
                </div>
              ) : (
                formData.properties.map((prop, idx) => (
                  <Card key={idx} className="relative">
                    <CardContent className="pt-4 pb-3 space-y-3">
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex-1 space-y-1">
                          <Label className="text-xs">Property Address *</Label>
                          <Input
                            value={prop.address}
                            onChange={(e) => updateArrayField<PropertyFormEntry>('properties', idx, 'address', e.target.value)}
                            placeholder="123 Main St, City, ST 12345"
                            className="h-8"
                          />
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => removeEntry('properties', idx)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        <div className="space-y-1">
                          <Label className="text-xs">Type</Label>
                          <Select 
                            value={prop.propertyType} 
                            onValueChange={(v) => updateArrayField<PropertyFormEntry>('properties', idx, 'propertyType', v)}
                          >
                            <SelectTrigger className="h-8">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="single_family">Single Family</SelectItem>
                              <SelectItem value="multi_family">Multi-Family</SelectItem>
                              <SelectItem value="condo">Condo</SelectItem>
                              <SelectItem value="commercial">Commercial</SelectItem>
                              <SelectItem value="land">Land</SelectItem>
                              <SelectItem value="unknown">Unknown</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Ownership</Label>
                          <Select 
                            value={prop.ownershipStatus} 
                            onValueChange={(v) => updateArrayField<PropertyFormEntry>('properties', idx, 'ownershipStatus', v)}
                          >
                            <SelectTrigger className="h-8">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="owner">Owner</SelectItem>
                              <SelectItem value="co_owner">Co-Owner</SelectItem>
                              <SelectItem value="prior_owner">Prior Owner</SelectItem>
                              <SelectItem value="unknown">Unknown</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Assessed Value</Label>
                          <Input
                            value={prop.assessedValue}
                            onChange={(e) => updateArrayField<PropertyFormEntry>('properties', idx, 'assessedValue', e.target.value)}
                            placeholder="$150,000"
                            className="h-8"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Market Value</Label>
                          <Input
                            value={prop.marketValue}
                            onChange={(e) => updateArrayField<PropertyFormEntry>('properties', idx, 'marketValue', e.target.value)}
                            placeholder="$175,000"
                            className="h-8"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => addEntry('properties', createEmptyProperty)}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-1" /> Add Property
              </Button>
            </TabsContent>

            {/* Banking Tab */}
            <TabsContent value="banking" className="space-y-3 mt-3">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 text-xs bg-amber-50 dark:bg-amber-950/30 p-2 rounded border border-amber-200 dark:border-amber-800">
                <AlertTriangle className="h-4 w-4" />
                <span>Bank account information requires high verification before enforcement action.</span>
              </div>
              {formData.banking.length === 0 ? (
                <div className="text-center text-muted-foreground py-4 text-sm">
                  No banking records added yet
                </div>
              ) : (
                formData.banking.map((bank, idx) => (
                  <Card key={idx} className="relative">
                    <CardContent className="pt-4 pb-3 space-y-3">
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex-1 grid grid-cols-3 gap-2">
                          <div className="space-y-1">
                            <Label className="text-xs">Bank Name *</Label>
                            <Input
                              value={bank.bankName}
                              onChange={(e) => updateArrayField<BankingFormEntry>('banking', idx, 'bankName', e.target.value)}
                              placeholder="Bank of America"
                              className="h-8"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Account Type</Label>
                            <Select 
                              value={bank.accountType} 
                              onValueChange={(v) => updateArrayField<BankingFormEntry>('banking', idx, 'accountType', v)}
                            >
                              <SelectTrigger className="h-8">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="checking">Checking</SelectItem>
                                <SelectItem value="savings">Savings</SelectItem>
                                <SelectItem value="business">Business</SelectItem>
                                <SelectItem value="unknown">Unknown</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Last 4 of Acct #</Label>
                            <Input
                              value={bank.accountLast4}
                              onChange={(e) => updateArrayField<BankingFormEntry>('banking', idx, 'accountLast4', e.target.value.slice(0, 4))}
                              placeholder="1234"
                              maxLength={4}
                              className="h-8"
                            />
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => removeEntry('banking', idx)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <Label className="text-xs">Routing Number</Label>
                          <Input
                            value={bank.routingNumber}
                            onChange={(e) => updateArrayField<BankingFormEntry>('banking', idx, 'routingNumber', e.target.value)}
                            placeholder="9 digits"
                            maxLength={9}
                            className="h-8"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Branch Address (for levy service)</Label>
                          <Input
                            value={bank.branchAddress}
                            onChange={(e) => updateArrayField<BankingFormEntry>('banking', idx, 'branchAddress', e.target.value)}
                            placeholder="Branch address"
                            className="h-8"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => addEntry('banking', createEmptyBanking)}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-1" /> Add Bank Account
              </Button>
            </TabsContent>

            {/* Legal Records Tab */}
            <TabsContent value="legal" className="space-y-3 mt-3">
              {formData.legalRecords.length === 0 ? (
                <div className="text-center text-muted-foreground py-4 text-sm">
                  No legal records added yet
                </div>
              ) : (
                formData.legalRecords.map((legal, idx) => (
                  <Card key={idx} className="relative">
                    <CardContent className="pt-4 pb-3 space-y-3">
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex-1 grid grid-cols-3 gap-2">
                          <div className="space-y-1">
                            <Label className="text-xs">Case Number *</Label>
                            <Input
                              value={legal.caseNumber}
                              onChange={(e) => updateArrayField<LegalFormEntry>('legalRecords', idx, 'caseNumber', e.target.value)}
                              placeholder="Case #"
                              className="h-8"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Case Type</Label>
                            <Select 
                              value={legal.caseType} 
                              onValueChange={(v) => updateArrayField<LegalFormEntry>('legalRecords', idx, 'caseType', v)}
                            >
                              <SelectTrigger className="h-8">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="civil">Civil</SelectItem>
                                <SelectItem value="bankruptcy">Bankruptcy</SelectItem>
                                <SelectItem value="judgment">Judgment</SelectItem>
                                <SelectItem value="lien">Lien</SelectItem>
                                <SelectItem value="criminal">Criminal</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Court Name</Label>
                            <Input
                              value={legal.courtName}
                              onChange={(e) => updateArrayField<LegalFormEntry>('legalRecords', idx, 'courtName', e.target.value)}
                              placeholder="Court"
                              className="h-8"
                            />
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => removeEntry('legalRecords', idx)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="space-y-1">
                          <Label className="text-xs">Filing Date</Label>
                          <Input
                            type="date"
                            value={legal.filingDate}
                            onChange={(e) => updateArrayField<LegalFormEntry>('legalRecords', idx, 'filingDate', e.target.value)}
                            className="h-8"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Status</Label>
                          <Input
                            value={legal.status}
                            onChange={(e) => updateArrayField<LegalFormEntry>('legalRecords', idx, 'status', e.target.value)}
                            placeholder="Active / Discharged"
                            className="h-8"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Amount ($)</Label>
                          <Input
                            value={legal.amount}
                            onChange={(e) => updateArrayField<LegalFormEntry>('legalRecords', idx, 'amount', e.target.value)}
                            placeholder="Amount"
                            className="h-8"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => addEntry('legalRecords', createEmptyLegal)}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-1" /> Add Legal Record
              </Button>
            </TabsContent>
          </Tabs>

          {/* Notes section */}
          <div className="space-y-1">
            <Label className="text-xs">Additional Notes</Label>
            <Textarea
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Any additional observations, quality notes, or context about this search..."
              rows={2}
              className="text-sm"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center pt-4 border-t mt-4">
          <div className="text-sm text-muted-foreground">
            {totalCount > 0 ? (
              <span className="font-medium text-foreground">{totalCount} leads ready to save</span>
            ) : (
              <span>Enter at least one lead to save</span>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending || totalCount === 0}
            >
              {saveMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save {totalCount} Lead{totalCount !== 1 ? 's' : ''}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
