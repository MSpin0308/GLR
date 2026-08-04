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
  Users, Car, Home, CreditCard, FileText, Scale, Briefcase, UserCheck
} from "lucide-react";

const LEXISNEXIS_CATALOG_NAME = "Manual Accurint Entry";

interface ManualLexisNexisEntryFormProps {
  caseId: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSuccess?: () => void;
}

// ============ Type Definitions ============
interface IdentitySummary {
  fullNameReported: string;
  firstName: string;
  middleName: string;
  lastName: string;
  suffix: string;
  dob: string;
  ssnLast4: string;
  ssnFullAvailable: boolean;
  driversLicense: string;
  driversLicenseState: string;
  matchConfidence: string;
  bankruptcyIndicator: boolean;
  propertyIndicator: boolean;
  corporateIndicator: boolean;
}

interface LNAddress {
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  zip: string;
  county: string;
  addressType: string;
  residenceType: string;
  sourceLabel: string;
  fromDate: string;
  toDate: string;
  isForService: boolean;
  isForMail: boolean;
  notes: string;
}

interface LNPhone {
  phoneNumber: string;
  phoneType: string;
  status: string;
  firstSeenDate: string;
  lastSeenDate: string;
  doNotCall: boolean;
  notes: string;
}

interface LNEmail {
  emailAddress: string;
  status: string;
  firstSeenDate: string;
  lastSeenDate: string;
  notes: string;
}

interface LNEmployer {
  employerName: string;
  employerDba: string;
  addressLine1: string;
  city: string;
  state: string;
  zip: string;
  employerPhone: string;
  positionTitle: string;
  occupationDescription: string;
  employmentStatus: string;
  startDate: string;
  endDate: string;
  incomeBand: string;
  sourceNotes: string;
}

interface LNProperty {
  propertyType: string;
  addressLine1: string;
  city: string;
  state: string;
  zip: string;
  county: string;
  apn: string;
  ownerType: string;
  ownershipRole: string;
  purchaseDate: string;
  purchasePrice: string;
  estimatedMarketValue: string;
  loanAmount: string;
  lienHolderName: string;
  equityEstimate: string;
  isPrimaryResidence: boolean;
  isTargetForLiens: boolean;
  notes: string;
}

interface LNVehicle {
  year: string;
  make: string;
  model: string;
  vin: string;
  plateNumber: string;
  plateState: string;
  registeredOwnerName: string;
  registeredOwnerAddress: string;
  lienHolderName: string;
  equityEstimate: string;
  isRepoCandidate: boolean;
  notes: string;
}

interface LNPublicRecord {
  recordType: string;
  courtOrAgencyName: string;
  caseNumber: string;
  filingDate: string;
  closingDate: string;
  amount: string;
  status: string;
  debtorNameOnRecord: string;
  creditorNameOnRecord: string;
  chapter: string;
  jurisdictionState: string;
  jurisdictionCounty: string;
  notes: string;
}

interface LNBusinessAffiliation {
  businessName: string;
  businessDba: string;
  businessType: string;
  role: string;
  addressLine1: string;
  city: string;
  state: string;
  zip: string;
  ein: string;
  startDate: string;
  endDate: string;
  status: string;
  notes: string;
}

interface LNAssociate {
  relationshipType: string;
  name: string;
  linkDescription: string;
  associatedAddress: string;
  associatedPhone: string;
  notes: string;
}

interface LNFormData {
  reportId: string;
  searchDate: string;
  searchedByProduct: string;
  costDollars: number;
  billedAmount: number;
  overallNotes: string;
  identity: IdentitySummary;
  addresses: LNAddress[];
  phones: LNPhone[];
  emails: LNEmail[];
  employers: LNEmployer[];
  properties: LNProperty[];
  vehicles: LNVehicle[];
  publicRecords: LNPublicRecord[];
  businessAffiliations: LNBusinessAffiliation[];
  associates: LNAssociate[];
}

// ============ Default Creators ============
const createEmptyIdentity = (): IdentitySummary => ({
  fullNameReported: "",
  firstName: "",
  middleName: "",
  lastName: "",
  suffix: "",
  dob: "",
  ssnLast4: "",
  ssnFullAvailable: false,
  driversLicense: "",
  driversLicenseState: "",
  matchConfidence: "",
  bankruptcyIndicator: false,
  propertyIndicator: false,
  corporateIndicator: false,
});

const createEmptyAddress = (): LNAddress => ({
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  zip: "",
  county: "",
  addressType: "CURRENT",
  residenceType: "UNKNOWN",
  sourceLabel: "",
  fromDate: "",
  toDate: "",
  isForService: false,
  isForMail: false,
  notes: "",
});

const createEmptyPhone = (): LNPhone => ({
  phoneNumber: "",
  phoneType: "UNKNOWN",
  status: "UNKNOWN",
  firstSeenDate: "",
  lastSeenDate: "",
  doNotCall: false,
  notes: "",
});

const createEmptyEmail = (): LNEmail => ({
  emailAddress: "",
  status: "UNKNOWN",
  firstSeenDate: "",
  lastSeenDate: "",
  notes: "",
});

const createEmptyEmployer = (): LNEmployer => ({
  employerName: "",
  employerDba: "",
  addressLine1: "",
  city: "",
  state: "",
  zip: "",
  employerPhone: "",
  positionTitle: "",
  occupationDescription: "",
  employmentStatus: "UNKNOWN",
  startDate: "",
  endDate: "",
  incomeBand: "",
  sourceNotes: "",
});

const createEmptyProperty = (): LNProperty => ({
  propertyType: "UNKNOWN",
  addressLine1: "",
  city: "",
  state: "",
  zip: "",
  county: "",
  apn: "",
  ownerType: "INDIVIDUAL",
  ownershipRole: "OWNER",
  purchaseDate: "",
  purchasePrice: "",
  estimatedMarketValue: "",
  loanAmount: "",
  lienHolderName: "",
  equityEstimate: "",
  isPrimaryResidence: false,
  isTargetForLiens: false,
  notes: "",
});

const createEmptyVehicle = (): LNVehicle => ({
  year: "",
  make: "",
  model: "",
  vin: "",
  plateNumber: "",
  plateState: "",
  registeredOwnerName: "",
  registeredOwnerAddress: "",
  lienHolderName: "",
  equityEstimate: "",
  isRepoCandidate: false,
  notes: "",
});

const createEmptyPublicRecord = (): LNPublicRecord => ({
  recordType: "JUDGMENT",
  courtOrAgencyName: "",
  caseNumber: "",
  filingDate: "",
  closingDate: "",
  amount: "",
  status: "UNKNOWN",
  debtorNameOnRecord: "",
  creditorNameOnRecord: "",
  chapter: "",
  jurisdictionState: "",
  jurisdictionCounty: "",
  notes: "",
});

const createEmptyBusinessAffiliation = (): LNBusinessAffiliation => ({
  businessName: "",
  businessDba: "",
  businessType: "LLC",
  role: "OWNER",
  addressLine1: "",
  city: "",
  state: "",
  zip: "",
  ein: "",
  startDate: "",
  endDate: "",
  status: "ACTIVE",
  notes: "",
});

const createEmptyAssociate = (): LNAssociate => ({
  relationshipType: "RELATIVE",
  name: "",
  linkDescription: "",
  associatedAddress: "",
  associatedPhone: "",
  notes: "",
});

const createInitialFormData = (): LNFormData => ({
  reportId: "",
  searchDate: new Date().toISOString().split('T')[0],
  searchedByProduct: "Accurint Contact & Locate",
  costDollars: 5,
  billedAmount: 15,
  overallNotes: "",
  identity: createEmptyIdentity(),
  addresses: [],
  phones: [],
  emails: [],
  employers: [],
  properties: [],
  vehicles: [],
  publicRecords: [],
  businessAffiliations: [],
  associates: [],
});

export function ManualLexisNexisEntryForm({ caseId, open = true, onOpenChange, onSuccess }: ManualLexisNexisEntryFormProps) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<LNFormData>(createInitialFormData);
  const [activeTab, setActiveTab] = useState("identity");
  const [previousScore, setPreviousScore] = useState<number | null>(null);

  // Fetch current composite score
  const { data: verificationScore } = useQuery({
    queryKey: ["verification-score-pre", caseId],
    queryFn: async () => {
      const { data } = await supabase
        .from("debtor_verification_scores")
        .select("composite_score")
        .eq("case_id", caseId)
        .maybeSingle();
      return data?.composite_score || 0;
    },
    enabled: open && !!caseId,
  });

  useEffect(() => {
    if (open && verificationScore !== undefined) {
      setPreviousScore(verificationScore);
    }
  }, [open, verificationScore]);

  // Fetch cost catalog
  const { data: catalog } = useQuery({
    queryKey: ["cost-catalog-lexisnexis"],
    queryFn: async () => {
      const { data } = await supabase
        .from("cost_catalog")
        .select("id, our_cost_cents, bill_to_client_cents")
        .eq("name", LEXISNEXIS_CATALOG_NAME)
        .single();
      return data;
    },
    enabled: open,
  });

  useEffect(() => {
    if (catalog) {
      setFormData(prev => ({
        ...prev,
        costDollars: (catalog.our_cost_cents || 500) / 100,
        billedAmount: (catalog.bill_to_client_cents || 1500) / 100,
      }));
    }
  }, [catalog]);

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      setFormData(createInitialFormData());
      setActiveTab("identity");
    }
  }, [open]);

  // Generic array helpers
  const addEntry = useCallback(<T,>(field: keyof LNFormData, creator: () => T) => {
    setFormData(prev => ({
      ...prev,
      [field]: [...(prev[field] as T[]), creator()]
    }));
  }, []);

  const removeEntry = useCallback((field: keyof LNFormData, index: number) => {
    setFormData(prev => ({
      ...prev,
      [field]: (prev[field] as any[]).filter((_, i) => i !== index)
    }));
  }, []);

  const updateEntry = useCallback(<T,>(field: keyof LNFormData, index: number, updates: Partial<T>) => {
    setFormData(prev => ({
      ...prev,
      [field]: (prev[field] as T[]).map((item, i) => i === index ? { ...item, ...updates } : item)
    }));
  }, []);

  const countFilled = (arr: any[], key: string) => arr.filter(x => x[key]?.trim?.()).length;

  const saveMutation = useMutation({
    mutationFn: async () => {
      const allInserts: any[] = [];
      let totalLeads = 0;

      // Identity lead (if has data)
      if (formData.identity.firstName || formData.identity.lastName) {
        allInserts.push({
          case_id: caseId,
          lead_type: 'identity',
          source: 'manual_lexisnexis',
          confidence_score: 0.95,
          status: 'verified',
          data: formData.identity,
        });
        totalLeads++;
      }

      // Addresses
      formData.addresses.forEach(addr => {
        if (!addr.addressLine1?.trim()) return;
        allInserts.push({
          case_id: caseId,
          lead_type: 'address',
          source: 'manual_lexisnexis',
          confidence_score: 0.90,
          status: 'verified',
          data: {
            address_line1: addr.addressLine1,
            address_line2: addr.addressLine2,
            city: addr.city,
            state: addr.state,
            zip: addr.zip,
            county: addr.county,
            address_type: addr.addressType,
            residence_type: addr.residenceType,
            source_label: addr.sourceLabel,
            from_date: addr.fromDate || null,
            to_date: addr.toDate || null,
            is_for_service: addr.isForService,
            is_for_mail: addr.isForMail,
            notes: addr.notes,
          },
        });
        totalLeads++;
      });

      // Phones
      formData.phones.forEach(phone => {
        if (!phone.phoneNumber?.trim()) return;
        allInserts.push({
          case_id: caseId,
          lead_type: 'phone',
          source: 'manual_lexisnexis',
          confidence_score: 0.85,
          status: 'verified',
          data: {
            phone_number: phone.phoneNumber,
            phone_type: phone.phoneType,
            status: phone.status,
            first_seen: phone.firstSeenDate || null,
            last_seen: phone.lastSeenDate || null,
            do_not_call: phone.doNotCall,
            notes: phone.notes,
          },
        });
        totalLeads++;
      });

      // Emails
      formData.emails.forEach(email => {
        if (!email.emailAddress?.trim()) return;
        allInserts.push({
          case_id: caseId,
          lead_type: 'email',
          source: 'manual_lexisnexis',
          confidence_score: 0.85,
          status: 'verified',
          data: {
            email: email.emailAddress,
            status: email.status,
            first_seen: email.firstSeenDate || null,
            last_seen: email.lastSeenDate || null,
            notes: email.notes,
          },
        });
        totalLeads++;
      });

      // Employers
      formData.employers.forEach(emp => {
        if (!emp.employerName?.trim()) return;
        allInserts.push({
          case_id: caseId,
          lead_type: 'employment',
          source: 'manual_lexisnexis',
          confidence_score: 0.90,
          status: 'verified',
          data: {
            employer_name: emp.employerName,
            employer_dba: emp.employerDba,
            address: emp.addressLine1,
            city: emp.city,
            state: emp.state,
            zip: emp.zip,
            phone: emp.employerPhone,
            job_title: emp.positionTitle,
            occupation: emp.occupationDescription,
            employment_status: emp.employmentStatus,
            start_date: emp.startDate || null,
            end_date: emp.endDate || null,
            income_band: emp.incomeBand,
            source_notes: emp.sourceNotes,
          },
        });
        totalLeads++;
      });

      // Properties
      formData.properties.forEach(prop => {
        if (!prop.addressLine1?.trim()) return;
        allInserts.push({
          case_id: caseId,
          lead_type: 'property',
          source: 'manual_lexisnexis',
          confidence_score: 0.90,
          status: 'verified',
          data: {
            property_type: prop.propertyType,
            address: prop.addressLine1,
            city: prop.city,
            state: prop.state,
            zip: prop.zip,
            county: prop.county,
            apn: prop.apn,
            owner_type: prop.ownerType,
            ownership_role: prop.ownershipRole,
            purchase_date: prop.purchaseDate || null,
            purchase_price: prop.purchasePrice ? parseFloat(prop.purchasePrice.replace(/[^0-9.]/g, '')) : null,
            market_value: prop.estimatedMarketValue ? parseFloat(prop.estimatedMarketValue.replace(/[^0-9.]/g, '')) : null,
            loan_amount: prop.loanAmount ? parseFloat(prop.loanAmount.replace(/[^0-9.]/g, '')) : null,
            lienholder: prop.lienHolderName,
            equity: prop.equityEstimate ? parseFloat(prop.equityEstimate.replace(/[^0-9.]/g, '')) : null,
            is_primary_residence: prop.isPrimaryResidence,
            is_target_for_liens: prop.isTargetForLiens,
            notes: prop.notes,
          },
        });
        totalLeads++;
      });

      // Vehicles
      formData.vehicles.forEach(veh => {
        if (!veh.make?.trim() && !veh.vin?.trim()) return;
        allInserts.push({
          case_id: caseId,
          lead_type: 'vehicle',
          source: 'manual_lexisnexis',
          confidence_score: 0.85,
          status: 'verified',
          data: {
            year: veh.year,
            make: veh.make,
            model: veh.model,
            vin: veh.vin?.toUpperCase(),
            plate: veh.plateNumber?.toUpperCase(),
            plate_state: veh.plateState,
            registered_owner: veh.registeredOwnerName,
            registered_owner_address: veh.registeredOwnerAddress,
            lienholder: veh.lienHolderName,
            equity: veh.equityEstimate ? parseFloat(veh.equityEstimate.replace(/[^0-9.]/g, '')) : null,
            is_repo_candidate: veh.isRepoCandidate,
            notes: veh.notes,
          },
        });
        totalLeads++;
      });

      // Public Records (Bankruptcies, Liens, Judgments, UCC)
      formData.publicRecords.forEach(rec => {
        if (!rec.caseNumber?.trim() && !rec.courtOrAgencyName?.trim()) return;
        const leadType = rec.recordType === 'BANKRUPTCY' ? 'bankruptcy' : 
                        rec.recordType === 'UCC' ? 'ucc_filing' : 'civil_record';
        allInserts.push({
          case_id: caseId,
          lead_type: leadType,
          source: 'manual_lexisnexis',
          confidence_score: 0.95,
          status: 'verified',
          data: {
            record_type: rec.recordType,
            court: rec.courtOrAgencyName,
            case_number: rec.caseNumber,
            filing_date: rec.filingDate || null,
            closing_date: rec.closingDate || null,
            amount: rec.amount ? parseFloat(rec.amount.replace(/[^0-9.]/g, '')) : null,
            status: rec.status,
            debtor_name: rec.debtorNameOnRecord,
            creditor_name: rec.creditorNameOnRecord,
            chapter: rec.chapter,
            state: rec.jurisdictionState,
            county: rec.jurisdictionCounty,
            notes: rec.notes,
          },
        });
        totalLeads++;
      });

      // Business Affiliations
      formData.businessAffiliations.forEach(biz => {
        if (!biz.businessName?.trim()) return;
        allInserts.push({
          case_id: caseId,
          lead_type: 'business',
          source: 'manual_lexisnexis',
          confidence_score: 0.85,
          status: 'verified',
          data: {
            business_name: biz.businessName,
            business_dba: biz.businessDba,
            business_type: biz.businessType,
            role: biz.role,
            address: biz.addressLine1,
            city: biz.city,
            state: biz.state,
            zip: biz.zip,
            ein: biz.ein,
            start_date: biz.startDate || null,
            end_date: biz.endDate || null,
            status: biz.status,
            notes: biz.notes,
          },
        });
        totalLeads++;
      });

      // Associates
      formData.associates.forEach(assoc => {
        if (!assoc.name?.trim()) return;
        allInserts.push({
          case_id: caseId,
          lead_type: 'associate',
          source: 'manual_lexisnexis',
          confidence_score: 0.80,
          status: 'verified',
          data: {
            relationship_type: assoc.relationshipType,
            name: assoc.name,
            link_description: assoc.linkDescription,
            address: assoc.associatedAddress,
            phone: assoc.associatedPhone,
            notes: assoc.notes,
          },
        });
        totalLeads++;
      });

      // Create trace_run record
      const { data: traceRun, error: traceError } = await supabase
        .from('trace_runs')
        .insert([{
          case_id: caseId,
          provider: 'accurint',
          search_type: 'comprehensive',
          status: 'completed',
          cost_cents: Math.round(formData.costDollars * 100),
          leads_created_count: totalLeads,
          search_params: { 
            report_id: formData.reportId,
            search_date: formData.searchDate, 
            product: formData.searchedByProduct,
            notes: formData.overallNotes 
          } as any,
          raw_payload: { manual_entry: true, form_data: formData } as any
        }])
        .select('id')
        .single();

      if (traceError) throw traceError;

      // Add trace_run_id and insert all leads
      if (allInserts.length > 0) {
        const insertsWithTraceRun = allInserts.map(insert => ({
          ...insert,
          trace_run_id: traceRun?.id
        }));
        const { error } = await supabase.from('debtor_intelligence_leads').insert(insertsWithTraceRun);
        if (error) throw error;
      }

      // Log research cost
      const { data: userData } = await supabase.auth.getUser();
      await supabase.from('debtor_research_log').insert({
        case_id: caseId,
        research_type: 'accurint',
        performed_by: userData.user?.id || null,
        cost_dollars: formData.costDollars,
        billable_to: 'client',
        billed_amount: formData.billedAmount,
        results_summary: `LexisNexis Accurint: ${totalLeads} leads`,
        search_params: { report_id: formData.reportId, product: formData.searchedByProduct },
        cost_catalog_id: catalog?.id || null,
      });

      // Trigger intelligence analyzer
      await supabase.functions.invoke('intelligence-analyzer', { body: { case_id: caseId } });

      return { totalLeads };
    },
    onSuccess: async (data) => {
      queryClient.invalidateQueries({ queryKey: ["intelligence-leads", caseId] });
      queryClient.invalidateQueries({ queryKey: ["trace-runs", caseId] });
      queryClient.invalidateQueries({ queryKey: ["verification-score", caseId] });

      // Check new score for feedback
      const { data: newScoreData } = await supabase
        .from("debtor_verification_scores")
        .select("composite_score")
        .eq("case_id", caseId)
        .maybeSingle();
      
      const newScore = newScoreData?.composite_score || 0;
      if (previousScore !== null && newScore > previousScore) {
        toast.success(`Score updated: ${previousScore}% → ${newScore}%`, { duration: 5000 });
      }

      toast.success(`LexisNexis results saved! ${data.totalLeads} leads added.`);
      onOpenChange?.(false);
      onSuccess?.();
    },
    onError: (error: any) => {
      console.error('Error saving LexisNexis results:', error);
      toast.error(error.message || 'Failed to save results');
    },
  });

  const totalEntries = 
    (formData.identity.firstName ? 1 : 0) +
    countFilled(formData.addresses, 'addressLine1') +
    countFilled(formData.phones, 'phoneNumber') +
    countFilled(formData.emails, 'emailAddress') +
    countFilled(formData.employers, 'employerName') +
    countFilled(formData.properties, 'addressLine1') +
    countFilled(formData.vehicles, 'make') +
    countFilled(formData.publicRecords, 'caseNumber') +
    countFilled(formData.businessAffiliations, 'businessName') +
    countFilled(formData.associates, 'name');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Scale className="h-5 w-5" />
            LexisNexis / Accurint - Manual Entry
          </DialogTitle>
          <DialogDescription>
            Enter results from LexisNexis Accurint lookup. Only enter actionable data you plan to use.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {/* Header: Cost & Report Info */}
          <Card className="mb-4">
            <CardContent className="pt-4">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div>
                  <Label>Report ID</Label>
                  <Input
                    value={formData.reportId}
                    onChange={e => setFormData(prev => ({ ...prev, reportId: e.target.value }))}
                    placeholder="LN report reference"
                  />
                </div>
                <div>
                  <Label>Search Date</Label>
                  <Input
                    type="date"
                    value={formData.searchDate}
                    onChange={e => setFormData(prev => ({ ...prev, searchDate: e.target.value }))}
                  />
                </div>
                <div>
                  <Label>Product</Label>
                  <Select 
                    value={formData.searchedByProduct}
                    onValueChange={v => setFormData(prev => ({ ...prev, searchedByProduct: v }))}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Accurint Contact & Locate">Contact & Locate</SelectItem>
                      <SelectItem value="Accurint Consumer Report">Consumer Report</SelectItem>
                      <SelectItem value="Bankruptcies/Liens/Judgments">BLJ Search</SelectItem>
                      <SelectItem value="Asset Search">Asset Search</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Cost ($)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.costDollars}
                    onChange={e => setFormData(prev => ({ ...prev, costDollars: parseFloat(e.target.value) || 0 }))}
                  />
                </div>
                <div>
                  <Label>Bill Amount ($)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.billedAmount}
                    onChange={e => setFormData(prev => ({ ...prev, billedAmount: parseFloat(e.target.value) || 0 }))}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
            <TabsList className="grid grid-cols-5 lg:grid-cols-10 w-full">
              <TabsTrigger value="identity" className="text-xs">
                <UserCheck className="h-3 w-3 mr-1" />Identity
              </TabsTrigger>
              <TabsTrigger value="addresses" className="text-xs">
                <MapPin className="h-3 w-3 mr-1" />Addr
                {formData.addresses.length > 0 && <Badge variant="secondary" className="ml-1 text-xs">{formData.addresses.length}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="phones" className="text-xs">
                <Phone className="h-3 w-3 mr-1" />Phone
                {formData.phones.length > 0 && <Badge variant="secondary" className="ml-1 text-xs">{formData.phones.length}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="employers" className="text-xs">
                <Briefcase className="h-3 w-3 mr-1" />Emp
                {formData.employers.length > 0 && <Badge variant="secondary" className="ml-1 text-xs">{formData.employers.length}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="properties" className="text-xs">
                <Home className="h-3 w-3 mr-1" />Prop
                {formData.properties.length > 0 && <Badge variant="secondary" className="ml-1 text-xs">{formData.properties.length}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="vehicles" className="text-xs">
                <Car className="h-3 w-3 mr-1" />Veh
                {formData.vehicles.length > 0 && <Badge variant="secondary" className="ml-1 text-xs">{formData.vehicles.length}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="publicRecords" className="text-xs">
                <FileText className="h-3 w-3 mr-1" />Legal
                {formData.publicRecords.length > 0 && <Badge variant="secondary" className="ml-1 text-xs">{formData.publicRecords.length}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="business" className="text-xs">
                <Building2 className="h-3 w-3 mr-1" />Biz
                {formData.businessAffiliations.length > 0 && <Badge variant="secondary" className="ml-1 text-xs">{formData.businessAffiliations.length}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="associates" className="text-xs">
                <Users className="h-3 w-3 mr-1" />Assoc
                {formData.associates.length > 0 && <Badge variant="secondary" className="ml-1 text-xs">{formData.associates.length}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="notes" className="text-xs">Notes</TabsTrigger>
            </TabsList>

            <div className="flex-1 mt-4 overflow-y-auto pr-2" style={{ maxHeight: 'calc(90vh - 280px)' }}>
              {/* Identity Tab */}
              <TabsContent value="identity" className="space-y-4 mt-0">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Identity Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div>
                        <Label>First Name</Label>
                        <Input value={formData.identity.firstName} onChange={e => setFormData(prev => ({ ...prev, identity: { ...prev.identity, firstName: e.target.value } }))} />
                      </div>
                      <div>
                        <Label>Middle Name</Label>
                        <Input value={formData.identity.middleName} onChange={e => setFormData(prev => ({ ...prev, identity: { ...prev.identity, middleName: e.target.value } }))} />
                      </div>
                      <div>
                        <Label>Last Name</Label>
                        <Input value={formData.identity.lastName} onChange={e => setFormData(prev => ({ ...prev, identity: { ...prev.identity, lastName: e.target.value } }))} />
                      </div>
                      <div>
                        <Label>Suffix</Label>
                        <Input value={formData.identity.suffix} onChange={e => setFormData(prev => ({ ...prev, identity: { ...prev.identity, suffix: e.target.value } }))} placeholder="Jr, Sr, III" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div>
                        <Label>DOB</Label>
                        <Input type="date" value={formData.identity.dob} onChange={e => setFormData(prev => ({ ...prev, identity: { ...prev.identity, dob: e.target.value } }))} />
                      </div>
                      <div>
                        <Label>SSN Last 4</Label>
                        <Input value={formData.identity.ssnLast4} onChange={e => setFormData(prev => ({ ...prev, identity: { ...prev.identity, ssnLast4: e.target.value } }))} maxLength={4} />
                      </div>
                      <div>
                        <Label>DL Number</Label>
                        <Input value={formData.identity.driversLicense} onChange={e => setFormData(prev => ({ ...prev, identity: { ...prev.identity, driversLicense: e.target.value } }))} />
                      </div>
                      <div>
                        <Label>DL State</Label>
                        <Input value={formData.identity.driversLicenseState} onChange={e => setFormData(prev => ({ ...prev, identity: { ...prev.identity, driversLicenseState: e.target.value } }))} maxLength={2} />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <Label>Match Confidence</Label>
                        <Input value={formData.identity.matchConfidence} onChange={e => setFormData(prev => ({ ...prev, identity: { ...prev.identity, matchConfidence: e.target.value } }))} placeholder="e.g. HIGH, 95%" />
                      </div>
                      <div className="flex items-center gap-4 pt-6">
                        <div className="flex items-center space-x-2">
                          <Checkbox checked={formData.identity.bankruptcyIndicator} onCheckedChange={c => setFormData(prev => ({ ...prev, identity: { ...prev.identity, bankruptcyIndicator: !!c } }))} />
                          <Label>BK Indicator</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox checked={formData.identity.propertyIndicator} onCheckedChange={c => setFormData(prev => ({ ...prev, identity: { ...prev.identity, propertyIndicator: !!c } }))} />
                          <Label>Property</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox checked={formData.identity.corporateIndicator} onCheckedChange={c => setFormData(prev => ({ ...prev, identity: { ...prev.identity, corporateIndicator: !!c } }))} />
                          <Label>Corporate</Label>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Addresses Tab */}
              <TabsContent value="addresses" className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">{formData.addresses.length} address(es)</span>
                  <Button type="button" size="sm" variant="outline" onClick={() => addEntry('addresses', createEmptyAddress)}>
                    <Plus className="h-4 w-4 mr-1" />Add Address
                  </Button>
                </div>
                {formData.addresses.map((addr, idx) => (
                  <Card key={idx}>
                    <CardContent className="pt-4 relative">
                      <Button type="button" variant="ghost" size="sm" className="absolute top-2 right-2" onClick={() => removeEntry('addresses', idx)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        <div className="col-span-2">
                          <Label>Address Line 1</Label>
                          <Input value={addr.addressLine1} onChange={e => updateEntry<LNAddress>('addresses', idx, { addressLine1: e.target.value })} />
                        </div>
                        <div>
                          <Label>Line 2</Label>
                          <Input value={addr.addressLine2} onChange={e => updateEntry<LNAddress>('addresses', idx, { addressLine2: e.target.value })} />
                        </div>
                        <div>
                          <Label>City</Label>
                          <Input value={addr.city} onChange={e => updateEntry<LNAddress>('addresses', idx, { city: e.target.value })} />
                        </div>
                        <div>
                          <Label>State</Label>
                          <Input value={addr.state} onChange={e => updateEntry<LNAddress>('addresses', idx, { state: e.target.value })} maxLength={2} />
                        </div>
                        <div>
                          <Label>ZIP</Label>
                          <Input value={addr.zip} onChange={e => updateEntry<LNAddress>('addresses', idx, { zip: e.target.value })} />
                        </div>
                        <div>
                          <Label>County</Label>
                          <Input value={addr.county} onChange={e => updateEntry<LNAddress>('addresses', idx, { county: e.target.value })} />
                        </div>
                        <div>
                          <Label>Type</Label>
                          <Select value={addr.addressType} onValueChange={v => updateEntry<LNAddress>('addresses', idx, { addressType: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="CURRENT">Current</SelectItem>
                              <SelectItem value="PRIOR">Prior</SelectItem>
                              <SelectItem value="POSSIBLE">Possible</SelectItem>
                              <SelectItem value="MAILING">Mailing</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Residence Type</Label>
                          <Select value={addr.residenceType} onValueChange={v => updateEntry<LNAddress>('addresses', idx, { residenceType: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="OWNER">Owner</SelectItem>
                              <SelectItem value="RENTER">Renter</SelectItem>
                              <SelectItem value="UNKNOWN">Unknown</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>From Date</Label>
                          <Input type="date" value={addr.fromDate} onChange={e => updateEntry<LNAddress>('addresses', idx, { fromDate: e.target.value })} />
                        </div>
                        <div>
                          <Label>To Date</Label>
                          <Input type="date" value={addr.toDate} onChange={e => updateEntry<LNAddress>('addresses', idx, { toDate: e.target.value })} />
                        </div>
                        <div className="flex items-center gap-4 pt-6">
                          <div className="flex items-center space-x-2">
                            <Checkbox checked={addr.isForService} onCheckedChange={c => updateEntry<LNAddress>('addresses', idx, { isForService: !!c })} />
                            <Label className="text-xs">Use for Service</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Checkbox checked={addr.isForMail} onCheckedChange={c => updateEntry<LNAddress>('addresses', idx, { isForMail: !!c })} />
                            <Label className="text-xs">Use for Mail</Label>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              {/* Phones Tab */}
              <TabsContent value="phones" className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">{formData.phones.length} phone(s) / {formData.emails.length} email(s)</span>
                  <div className="flex gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={() => addEntry('phones', createEmptyPhone)}>
                      <Plus className="h-4 w-4 mr-1" />Add Phone
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => addEntry('emails', createEmptyEmail)}>
                      <Plus className="h-4 w-4 mr-1" />Add Email
                    </Button>
                  </div>
                </div>
                {formData.phones.map((phone, idx) => (
                  <Card key={`phone-${idx}`}>
                    <CardContent className="pt-4 relative">
                      <Button type="button" variant="ghost" size="sm" className="absolute top-2 right-2" onClick={() => removeEntry('phones', idx)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div>
                          <Label>Phone Number</Label>
                          <Input value={phone.phoneNumber} onChange={e => updateEntry<LNPhone>('phones', idx, { phoneNumber: e.target.value })} />
                        </div>
                        <div>
                          <Label>Type</Label>
                          <Select value={phone.phoneType} onValueChange={v => updateEntry<LNPhone>('phones', idx, { phoneType: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="MOBILE">Mobile</SelectItem>
                              <SelectItem value="HOME">Home</SelectItem>
                              <SelectItem value="WORK">Work</SelectItem>
                              <SelectItem value="UNKNOWN">Unknown</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Status</Label>
                          <Select value={phone.status} onValueChange={v => updateEntry<LNPhone>('phones', idx, { status: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="CURRENT">Current</SelectItem>
                              <SelectItem value="PRIOR">Prior</SelectItem>
                              <SelectItem value="DISCONNECTED">Disconnected</SelectItem>
                              <SelectItem value="UNKNOWN">Unknown</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="flex items-center pt-6">
                          <Checkbox checked={phone.doNotCall} onCheckedChange={c => updateEntry<LNPhone>('phones', idx, { doNotCall: !!c })} />
                          <Label className="ml-2 text-xs">Do Not Call</Label>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {formData.emails.map((email, idx) => (
                  <Card key={`email-${idx}`}>
                    <CardContent className="pt-4 relative">
                      <Button type="button" variant="ghost" size="sm" className="absolute top-2 right-2" onClick={() => removeEntry('emails', idx)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        <div className="col-span-2">
                          <Label>Email Address</Label>
                          <Input type="email" value={email.emailAddress} onChange={e => updateEntry<LNEmail>('emails', idx, { emailAddress: e.target.value })} />
                        </div>
                        <div>
                          <Label>Status</Label>
                          <Select value={email.status} onValueChange={v => updateEntry<LNEmail>('emails', idx, { status: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="CURRENT">Current</SelectItem>
                              <SelectItem value="PRIOR">Prior</SelectItem>
                              <SelectItem value="UNKNOWN">Unknown</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              {/* Employers Tab */}
              <TabsContent value="employers" className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">{formData.employers.length} employer(s)</span>
                  <Button type="button" size="sm" variant="outline" onClick={() => addEntry('employers', createEmptyEmployer)}>
                    <Plus className="h-4 w-4 mr-1" />Add Employer
                  </Button>
                </div>
                {formData.employers.map((emp, idx) => (
                  <Card key={idx}>
                    <CardContent className="pt-4 relative">
                      <Button type="button" variant="ghost" size="sm" className="absolute top-2 right-2" onClick={() => removeEntry('employers', idx)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        <div className="col-span-2">
                          <Label>Employer Name</Label>
                          <Input value={emp.employerName} onChange={e => updateEntry<LNEmployer>('employers', idx, { employerName: e.target.value })} />
                        </div>
                        <div>
                          <Label>DBA</Label>
                          <Input value={emp.employerDba} onChange={e => updateEntry<LNEmployer>('employers', idx, { employerDba: e.target.value })} />
                        </div>
                        <div className="col-span-2">
                          <Label>Address</Label>
                          <Input value={emp.addressLine1} onChange={e => updateEntry<LNEmployer>('employers', idx, { addressLine1: e.target.value })} />
                        </div>
                        <div>
                          <Label>City</Label>
                          <Input value={emp.city} onChange={e => updateEntry<LNEmployer>('employers', idx, { city: e.target.value })} />
                        </div>
                        <div>
                          <Label>State</Label>
                          <Input value={emp.state} onChange={e => updateEntry<LNEmployer>('employers', idx, { state: e.target.value })} maxLength={2} />
                        </div>
                        <div>
                          <Label>Phone</Label>
                          <Input value={emp.employerPhone} onChange={e => updateEntry<LNEmployer>('employers', idx, { employerPhone: e.target.value })} />
                        </div>
                        <div>
                          <Label>Position Title</Label>
                          <Input value={emp.positionTitle} onChange={e => updateEntry<LNEmployer>('employers', idx, { positionTitle: e.target.value })} />
                        </div>
                        <div>
                          <Label>Status</Label>
                          <Select value={emp.employmentStatus} onValueChange={v => updateEntry<LNEmployer>('employers', idx, { employmentStatus: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="CURRENT">Current</SelectItem>
                              <SelectItem value="PRIOR">Prior</SelectItem>
                              <SelectItem value="UNKNOWN">Unknown</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Start Date</Label>
                          <Input type="date" value={emp.startDate} onChange={e => updateEntry<LNEmployer>('employers', idx, { startDate: e.target.value })} />
                        </div>
                        <div>
                          <Label>End Date</Label>
                          <Input type="date" value={emp.endDate} onChange={e => updateEntry<LNEmployer>('employers', idx, { endDate: e.target.value })} />
                        </div>
                        <div>
                          <Label>Income Band</Label>
                          <Input value={emp.incomeBand} onChange={e => updateEntry<LNEmployer>('employers', idx, { incomeBand: e.target.value })} placeholder="e.g. $50-75k" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              {/* Properties Tab */}
              <TabsContent value="properties" className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">{formData.properties.length} property(ies)</span>
                  <Button type="button" size="sm" variant="outline" onClick={() => addEntry('properties', createEmptyProperty)}>
                    <Plus className="h-4 w-4 mr-1" />Add Property
                  </Button>
                </div>
                {formData.properties.map((prop, idx) => (
                  <Card key={idx}>
                    <CardContent className="pt-4 relative">
                      <Button type="button" variant="ghost" size="sm" className="absolute top-2 right-2" onClick={() => removeEntry('properties', idx)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        <div className="col-span-2">
                          <Label>Property Address</Label>
                          <Input value={prop.addressLine1} onChange={e => updateEntry<LNProperty>('properties', idx, { addressLine1: e.target.value })} />
                        </div>
                        <div>
                          <Label>Type</Label>
                          <Select value={prop.propertyType} onValueChange={v => updateEntry<LNProperty>('properties', idx, { propertyType: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="SFR">Single Family</SelectItem>
                              <SelectItem value="CONDO">Condo</SelectItem>
                              <SelectItem value="MULTI_FAMILY">Multi-Family</SelectItem>
                              <SelectItem value="LAND">Land</SelectItem>
                              <SelectItem value="COMMERCIAL">Commercial</SelectItem>
                              <SelectItem value="UNKNOWN">Unknown</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>City</Label>
                          <Input value={prop.city} onChange={e => updateEntry<LNProperty>('properties', idx, { city: e.target.value })} />
                        </div>
                        <div>
                          <Label>State</Label>
                          <Input value={prop.state} onChange={e => updateEntry<LNProperty>('properties', idx, { state: e.target.value })} maxLength={2} />
                        </div>
                        <div>
                          <Label>County</Label>
                          <Input value={prop.county} onChange={e => updateEntry<LNProperty>('properties', idx, { county: e.target.value })} />
                        </div>
                        <div>
                          <Label>APN/Parcel #</Label>
                          <Input value={prop.apn} onChange={e => updateEntry<LNProperty>('properties', idx, { apn: e.target.value })} />
                        </div>
                        <div>
                          <Label>Ownership Role</Label>
                          <Select value={prop.ownershipRole} onValueChange={v => updateEntry<LNProperty>('properties', idx, { ownershipRole: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="OWNER">Owner</SelectItem>
                              <SelectItem value="CO_OWNER">Co-Owner</SelectItem>
                              <SelectItem value="TRUSTEE">Trustee</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Purchase Price</Label>
                          <Input value={prop.purchasePrice} onChange={e => updateEntry<LNProperty>('properties', idx, { purchasePrice: e.target.value })} placeholder="$" />
                        </div>
                        <div>
                          <Label>Market Value</Label>
                          <Input value={prop.estimatedMarketValue} onChange={e => updateEntry<LNProperty>('properties', idx, { estimatedMarketValue: e.target.value })} placeholder="$" />
                        </div>
                        <div>
                          <Label>Loan Amount</Label>
                          <Input value={prop.loanAmount} onChange={e => updateEntry<LNProperty>('properties', idx, { loanAmount: e.target.value })} placeholder="$" />
                        </div>
                        <div>
                          <Label>Lien Holder</Label>
                          <Input value={prop.lienHolderName} onChange={e => updateEntry<LNProperty>('properties', idx, { lienHolderName: e.target.value })} />
                        </div>
                        <div>
                          <Label>Equity Estimate</Label>
                          <Input value={prop.equityEstimate} onChange={e => updateEntry<LNProperty>('properties', idx, { equityEstimate: e.target.value })} placeholder="$" />
                        </div>
                        <div className="flex items-center gap-4 pt-6">
                          <div className="flex items-center space-x-2">
                            <Checkbox checked={prop.isPrimaryResidence} onCheckedChange={c => updateEntry<LNProperty>('properties', idx, { isPrimaryResidence: !!c })} />
                            <Label className="text-xs">Primary Residence</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Checkbox checked={prop.isTargetForLiens} onCheckedChange={c => updateEntry<LNProperty>('properties', idx, { isTargetForLiens: !!c })} />
                            <Label className="text-xs">Target for Lien</Label>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              {/* Vehicles Tab */}
              <TabsContent value="vehicles" className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">{formData.vehicles.length} vehicle(s)</span>
                  <Button type="button" size="sm" variant="outline" onClick={() => addEntry('vehicles', createEmptyVehicle)}>
                    <Plus className="h-4 w-4 mr-1" />Add Vehicle
                  </Button>
                </div>
                {formData.vehicles.map((veh, idx) => (
                  <Card key={idx}>
                    <CardContent className="pt-4 relative">
                      <Button type="button" variant="ghost" size="sm" className="absolute top-2 right-2" onClick={() => removeEntry('vehicles', idx)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div>
                          <Label>Year</Label>
                          <Input value={veh.year} onChange={e => updateEntry<LNVehicle>('vehicles', idx, { year: e.target.value })} />
                        </div>
                        <div>
                          <Label>Make</Label>
                          <Input value={veh.make} onChange={e => updateEntry<LNVehicle>('vehicles', idx, { make: e.target.value })} />
                        </div>
                        <div>
                          <Label>Model</Label>
                          <Input value={veh.model} onChange={e => updateEntry<LNVehicle>('vehicles', idx, { model: e.target.value })} />
                        </div>
                        <div>
                          <Label>VIN</Label>
                          <Input value={veh.vin} onChange={e => updateEntry<LNVehicle>('vehicles', idx, { vin: e.target.value })} />
                        </div>
                        <div>
                          <Label>Plate #</Label>
                          <Input value={veh.plateNumber} onChange={e => updateEntry<LNVehicle>('vehicles', idx, { plateNumber: e.target.value })} />
                        </div>
                        <div>
                          <Label>Plate State</Label>
                          <Input value={veh.plateState} onChange={e => updateEntry<LNVehicle>('vehicles', idx, { plateState: e.target.value })} maxLength={2} />
                        </div>
                        <div>
                          <Label>Lienholder</Label>
                          <Input value={veh.lienHolderName} onChange={e => updateEntry<LNVehicle>('vehicles', idx, { lienHolderName: e.target.value })} />
                        </div>
                        <div>
                          <Label>Equity Est.</Label>
                          <Input value={veh.equityEstimate} onChange={e => updateEntry<LNVehicle>('vehicles', idx, { equityEstimate: e.target.value })} placeholder="$" />
                        </div>
                        <div className="flex items-center pt-6">
                          <Checkbox checked={veh.isRepoCandidate} onCheckedChange={c => updateEntry<LNVehicle>('vehicles', idx, { isRepoCandidate: !!c })} />
                          <Label className="ml-2 text-xs">Repo Candidate</Label>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              {/* Public Records Tab */}
              <TabsContent value="publicRecords" className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">{formData.publicRecords.length} record(s)</span>
                  <Button type="button" size="sm" variant="outline" onClick={() => addEntry('publicRecords', createEmptyPublicRecord)}>
                    <Plus className="h-4 w-4 mr-1" />Add Record
                  </Button>
                </div>
                {formData.publicRecords.map((rec, idx) => (
                  <Card key={idx}>
                    <CardContent className="pt-4 relative">
                      <Button type="button" variant="ghost" size="sm" className="absolute top-2 right-2" onClick={() => removeEntry('publicRecords', idx)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        <div>
                          <Label>Record Type</Label>
                          <Select value={rec.recordType} onValueChange={v => updateEntry<LNPublicRecord>('publicRecords', idx, { recordType: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="BANKRUPTCY">Bankruptcy</SelectItem>
                              <SelectItem value="LIEN">Lien</SelectItem>
                              <SelectItem value="JUDGMENT">Judgment</SelectItem>
                              <SelectItem value="UCC">UCC Filing</SelectItem>
                              <SelectItem value="OTHER">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Case Number</Label>
                          <Input value={rec.caseNumber} onChange={e => updateEntry<LNPublicRecord>('publicRecords', idx, { caseNumber: e.target.value })} />
                        </div>
                        <div>
                          <Label>Court/Agency</Label>
                          <Input value={rec.courtOrAgencyName} onChange={e => updateEntry<LNPublicRecord>('publicRecords', idx, { courtOrAgencyName: e.target.value })} />
                        </div>
                        <div>
                          <Label>Filing Date</Label>
                          <Input type="date" value={rec.filingDate} onChange={e => updateEntry<LNPublicRecord>('publicRecords', idx, { filingDate: e.target.value })} />
                        </div>
                        <div>
                          <Label>Amount</Label>
                          <Input value={rec.amount} onChange={e => updateEntry<LNPublicRecord>('publicRecords', idx, { amount: e.target.value })} placeholder="$" />
                        </div>
                        <div>
                          <Label>Status</Label>
                          <Select value={rec.status} onValueChange={v => updateEntry<LNPublicRecord>('publicRecords', idx, { status: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="OPEN">Open</SelectItem>
                              <SelectItem value="SATISFIED">Satisfied</SelectItem>
                              <SelectItem value="DISCHARGED">Discharged</SelectItem>
                              <SelectItem value="RELEASED">Released</SelectItem>
                              <SelectItem value="UNKNOWN">Unknown</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        {rec.recordType === 'BANKRUPTCY' && (
                          <div>
                            <Label>Chapter</Label>
                            <Select value={rec.chapter} onValueChange={v => updateEntry<LNPublicRecord>('publicRecords', idx, { chapter: v })}>
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="7">Chapter 7</SelectItem>
                                <SelectItem value="11">Chapter 11</SelectItem>
                                <SelectItem value="13">Chapter 13</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                        <div>
                          <Label>State</Label>
                          <Input value={rec.jurisdictionState} onChange={e => updateEntry<LNPublicRecord>('publicRecords', idx, { jurisdictionState: e.target.value })} maxLength={2} />
                        </div>
                        <div>
                          <Label>County</Label>
                          <Input value={rec.jurisdictionCounty} onChange={e => updateEntry<LNPublicRecord>('publicRecords', idx, { jurisdictionCounty: e.target.value })} />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              {/* Business Affiliations Tab */}
              <TabsContent value="business" className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">{formData.businessAffiliations.length} affiliation(s)</span>
                  <Button type="button" size="sm" variant="outline" onClick={() => addEntry('businessAffiliations', createEmptyBusinessAffiliation)}>
                    <Plus className="h-4 w-4 mr-1" />Add Business
                  </Button>
                </div>
                {formData.businessAffiliations.map((biz, idx) => (
                  <Card key={idx}>
                    <CardContent className="pt-4 relative">
                      <Button type="button" variant="ghost" size="sm" className="absolute top-2 right-2" onClick={() => removeEntry('businessAffiliations', idx)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        <div className="col-span-2">
                          <Label>Business Name</Label>
                          <Input value={biz.businessName} onChange={e => updateEntry<LNBusinessAffiliation>('businessAffiliations', idx, { businessName: e.target.value })} />
                        </div>
                        <div>
                          <Label>Type</Label>
                          <Select value={biz.businessType} onValueChange={v => updateEntry<LNBusinessAffiliation>('businessAffiliations', idx, { businessType: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="LLC">LLC</SelectItem>
                              <SelectItem value="CORP">Corporation</SelectItem>
                              <SelectItem value="PARTNERSHIP">Partnership</SelectItem>
                              <SelectItem value="SOLE_PROP">Sole Prop</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Role</Label>
                          <Select value={biz.role} onValueChange={v => updateEntry<LNBusinessAffiliation>('businessAffiliations', idx, { role: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="OWNER">Owner</SelectItem>
                              <SelectItem value="OFFICER">Officer</SelectItem>
                              <SelectItem value="DIRECTOR">Director</SelectItem>
                              <SelectItem value="MEMBER">Member</SelectItem>
                              <SelectItem value="REGISTERED_AGENT">Registered Agent</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Status</Label>
                          <Select value={biz.status} onValueChange={v => updateEntry<LNBusinessAffiliation>('businessAffiliations', idx, { status: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="ACTIVE">Active</SelectItem>
                              <SelectItem value="DISSOLVED">Dissolved</SelectItem>
                              <SelectItem value="UNKNOWN">Unknown</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>EIN</Label>
                          <Input value={biz.ein} onChange={e => updateEntry<LNBusinessAffiliation>('businessAffiliations', idx, { ein: e.target.value })} />
                        </div>
                        <div>
                          <Label>State</Label>
                          <Input value={biz.state} onChange={e => updateEntry<LNBusinessAffiliation>('businessAffiliations', idx, { state: e.target.value })} maxLength={2} />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              {/* Associates Tab */}
              <TabsContent value="associates" className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">{formData.associates.length} associate(s)</span>
                  <Button type="button" size="sm" variant="outline" onClick={() => addEntry('associates', createEmptyAssociate)}>
                    <Plus className="h-4 w-4 mr-1" />Add Associate
                  </Button>
                </div>
                {formData.associates.map((assoc, idx) => (
                  <Card key={idx}>
                    <CardContent className="pt-4 relative">
                      <Button type="button" variant="ghost" size="sm" className="absolute top-2 right-2" onClick={() => removeEntry('associates', idx)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        <div>
                          <Label>Name</Label>
                          <Input value={assoc.name} onChange={e => updateEntry<LNAssociate>('associates', idx, { name: e.target.value })} />
                        </div>
                        <div>
                          <Label>Relationship</Label>
                          <Select value={assoc.relationshipType} onValueChange={v => updateEntry<LNAssociate>('associates', idx, { relationshipType: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="SPOUSE">Spouse</SelectItem>
                              <SelectItem value="EX_SPOUSE">Ex-Spouse</SelectItem>
                              <SelectItem value="RELATIVE">Relative</SelectItem>
                              <SelectItem value="ASSOCIATE">Associate</SelectItem>
                              <SelectItem value="HOUSEHOLD_MEMBER">Household Member</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Link Description</Label>
                          <Input value={assoc.linkDescription} onChange={e => updateEntry<LNAssociate>('associates', idx, { linkDescription: e.target.value })} placeholder="How LN describes connection" />
                        </div>
                        <div>
                          <Label>Address</Label>
                          <Input value={assoc.associatedAddress} onChange={e => updateEntry<LNAssociate>('associates', idx, { associatedAddress: e.target.value })} />
                        </div>
                        <div>
                          <Label>Phone</Label>
                          <Input value={assoc.associatedPhone} onChange={e => updateEntry<LNAssociate>('associates', idx, { associatedPhone: e.target.value })} />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              {/* Notes Tab */}
              <TabsContent value="notes">
                <Card>
                  <CardContent className="pt-4">
                    <Label>Overall Notes</Label>
                    <Textarea
                      value={formData.overallNotes}
                      onChange={e => setFormData(prev => ({ ...prev, overallNotes: e.target.value }))}
                      placeholder="Any additional notes about this LexisNexis search..."
                      rows={6}
                    />
                  </CardContent>
                </Card>
              </TabsContent>
            </div>
          </Tabs>
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center pt-4 border-t">
          <div className="text-sm text-muted-foreground">
            {totalEntries} total entries to save
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange?.(false)}>Cancel</Button>
            <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || totalEntries === 0}>
              {saveMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                `Save ${totalEntries} Leads`
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
