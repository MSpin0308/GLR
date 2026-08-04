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
import { Loader2, Plus, Trash2, Briefcase, DollarSign, FileCheck, Building2 } from "lucide-react";
import { RolodexAutocomplete } from "@/components/rolodex/RolodexAutocomplete";

const WORK_NUMBER_CATALOG_NAME = "Work Number Verification";

interface ManualWorkNumberEntryFormProps {
  caseId: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSuccess?: () => void;
}

// ============ Type Definitions ============
interface VerificationHeader {
  subjectName: string;
  subjectSsnLast4: string;
  subjectDob: string;
  verificationType: string;
  verificationDate: string;
  verifierReferenceNumber: string;
  requestReason: string;
  notes: string;
}

interface WNEmployer {
  employerName: string;
  employerCode: string;
  addressLine1: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
  employerType: string;
  divisionOrLocation: string;
  selectedOrgId: string | null;
}

interface WNEmployment {
  jobTitleCurrent: string;
  jobTitleOriginal: string;
  employmentStatus: string;
  employmentType: string;
  hireDate: string;
  originalHireDate: string;
  mostRecentStartDate: string;
  terminationDate: string;
  terminationReason: string;
  standardHoursPerWeek: string;
  workLocationCity: string;
  workLocationState: string;
  unionStatus: string;
  jobCategory: string;
  notes: string;
}

interface WNIncomeSummary {
  payFrequency: string;
  payType: string;
  basePayRate: string;
  currency: string;
  lastPayDate: string;
  ytdGrossPay: string;
  ytdNetPay: string;
  ytdHoursWorked: string;
  ytdBasePay: string;
  ytdOvertimePay: string;
  ytdBonus: string;
  ytdCommission: string;
  ytdOtherComp: string;
  priorYearGrossPay: string;
  priorYearBasePay: string;
  priorYearOvertime: string;
  priorYearBonus: string;
  priorYearCommission: string;
  notes: string;
}

interface WNFormData {
  costDollars: number;
  billedAmount: number;
  verificationHeader: VerificationHeader;
  employers: WNEmployer[];
  employmentDetails: WNEmployment[];
  incomeSummaries: WNIncomeSummary[];
}

// ============ Default Creators ============
const createEmptyVerificationHeader = (): VerificationHeader => ({
  subjectName: "",
  subjectSsnLast4: "",
  subjectDob: "",
  verificationType: "EMPLOYMENT_ONLY",
  verificationDate: new Date().toISOString().split('T')[0],
  verifierReferenceNumber: "",
  requestReason: "employment",
  notes: "",
});

const createEmptyEmployer = (): WNEmployer => ({
  employerName: "",
  employerCode: "",
  addressLine1: "",
  city: "",
  state: "",
  zip: "",
  phone: "",
  employerType: "PRIVATE",
  divisionOrLocation: "",
  selectedOrgId: null,
});

const createEmptyEmployment = (): WNEmployment => ({
  jobTitleCurrent: "",
  jobTitleOriginal: "",
  employmentStatus: "ACTIVE",
  employmentType: "FULL_TIME",
  hireDate: "",
  originalHireDate: "",
  mostRecentStartDate: "",
  terminationDate: "",
  terminationReason: "",
  standardHoursPerWeek: "",
  workLocationCity: "",
  workLocationState: "",
  unionStatus: "",
  jobCategory: "",
  notes: "",
});

const createEmptyIncomeSummary = (): WNIncomeSummary => ({
  payFrequency: "BIWEEKLY",
  payType: "SALARIED",
  basePayRate: "",
  currency: "USD",
  lastPayDate: "",
  ytdGrossPay: "",
  ytdNetPay: "",
  ytdHoursWorked: "",
  ytdBasePay: "",
  ytdOvertimePay: "",
  ytdBonus: "",
  ytdCommission: "",
  ytdOtherComp: "",
  priorYearGrossPay: "",
  priorYearBasePay: "",
  priorYearOvertime: "",
  priorYearBonus: "",
  priorYearCommission: "",
  notes: "",
});

const createInitialFormData = (): WNFormData => ({
  costDollars: 40,
  billedAmount: 75,
  verificationHeader: createEmptyVerificationHeader(),
  employers: [createEmptyEmployer()],
  employmentDetails: [createEmptyEmployment()],
  incomeSummaries: [],
});

export function ManualWorkNumberEntryForm({ caseId, open = true, onOpenChange, onSuccess }: ManualWorkNumberEntryFormProps) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<WNFormData>(createInitialFormData);
  const [activeTab, setActiveTab] = useState("verification");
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
    queryKey: ["cost-catalog-worknumber"],
    queryFn: async () => {
      const { data } = await supabase
        .from("cost_catalog")
        .select("id, our_cost_cents, bill_to_debtor_cents")
        .eq("name", WORK_NUMBER_CATALOG_NAME)
        .single();
      return data;
    },
    enabled: open,
  });

  useEffect(() => {
    if (catalog) {
      setFormData(prev => ({
        ...prev,
        costDollars: (catalog.our_cost_cents || 4000) / 100,
        billedAmount: (catalog.bill_to_debtor_cents || 7500) / 100,
      }));
    }
  }, [catalog]);

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      setFormData(createInitialFormData());
      setActiveTab("verification");
    }
  }, [open]);

  // Generic array helpers
  const addEntry = useCallback(<T,>(field: keyof WNFormData, creator: () => T) => {
    setFormData(prev => ({
      ...prev,
      [field]: [...(prev[field] as T[]), creator()]
    }));
  }, []);

  const removeEntry = useCallback((field: keyof WNFormData, index: number) => {
    setFormData(prev => ({
      ...prev,
      [field]: (prev[field] as any[]).filter((_, i) => i !== index)
    }));
  }, []);

  const updateEntry = useCallback(<T,>(field: keyof WNFormData, index: number, updates: Partial<T>) => {
    setFormData(prev => ({
      ...prev,
      [field]: (prev[field] as T[]).map((item, i) => i === index ? { ...item, ...updates } : item)
    }));
  }, []);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const allInserts: any[] = [];
      let totalLeads = 0;

      // Create trace_run record first
      const { data: traceRun, error: traceError } = await supabase
        .from('trace_runs')
        .insert([{
          case_id: caseId,
          provider: 'worknumber',
          search_type: 'employment_verification',
          status: 'completed',
          cost_cents: Math.round(formData.costDollars * 100),
          leads_created_count: 0, // Will update after
          search_params: { 
            verification_type: formData.verificationHeader.verificationType,
            verification_date: formData.verificationHeader.verificationDate,
            reference_number: formData.verificationHeader.verifierReferenceNumber,
          } as any,
          raw_payload: { manual_entry: true, form_data: formData } as any
        }])
        .select('id')
        .single();

      if (traceError) throw traceError;

      // Process each employer with corresponding employment and income data
      formData.employers.forEach((emp, idx) => {
        if (!emp.employerName?.trim()) return;

        const employment = formData.employmentDetails[idx] || createEmptyEmployment();
        const income = formData.incomeSummaries[idx];

        // Create or link employer to Rolodex
        const employerData: any = {
          employer_name: emp.employerName,
          employer_code: emp.employerCode,
          address: emp.addressLine1,
          city: emp.city,
          state: emp.state,
          zip: emp.zip,
          phone: emp.phone,
          employer_type: emp.employerType,
          division: emp.divisionOrLocation,
          employer_org_id: emp.selectedOrgId,
          // Employment details
          job_title: employment.jobTitleCurrent,
          job_title_original: employment.jobTitleOriginal,
          employment_status: employment.employmentStatus,
          employment_type: employment.employmentType,
          hire_date: employment.hireDate || null,
          original_hire_date: employment.originalHireDate || null,
          most_recent_start_date: employment.mostRecentStartDate || null,
          termination_date: employment.terminationDate || null,
          termination_reason: employment.terminationReason,
          standard_hours_per_week: employment.standardHoursPerWeek ? parseInt(employment.standardHoursPerWeek) : null,
          work_location_city: employment.workLocationCity,
          work_location_state: employment.workLocationState,
          union_status: employment.unionStatus,
          job_category: employment.jobCategory,
          employment_notes: employment.notes,
          // Verification metadata
          verification_type: formData.verificationHeader.verificationType,
          verification_date: formData.verificationHeader.verificationDate,
          verifier_reference: formData.verificationHeader.verifierReferenceNumber,
          request_reason: formData.verificationHeader.requestReason,
        };

        // Add income data if available
        if (income) {
          employerData.pay_frequency = income.payFrequency;
          employerData.pay_type = income.payType;
          employerData.base_pay_rate = income.basePayRate ? parseFloat(income.basePayRate.replace(/[^0-9.]/g, '')) : null;
          employerData.last_pay_date = income.lastPayDate || null;
          employerData.ytd_gross_pay = income.ytdGrossPay ? parseFloat(income.ytdGrossPay.replace(/[^0-9.]/g, '')) : null;
          employerData.ytd_net_pay = income.ytdNetPay ? parseFloat(income.ytdNetPay.replace(/[^0-9.]/g, '')) : null;
          employerData.ytd_hours_worked = income.ytdHoursWorked ? parseFloat(income.ytdHoursWorked) : null;
          employerData.ytd_base_pay = income.ytdBasePay ? parseFloat(income.ytdBasePay.replace(/[^0-9.]/g, '')) : null;
          employerData.ytd_overtime_pay = income.ytdOvertimePay ? parseFloat(income.ytdOvertimePay.replace(/[^0-9.]/g, '')) : null;
          employerData.ytd_bonus = income.ytdBonus ? parseFloat(income.ytdBonus.replace(/[^0-9.]/g, '')) : null;
          employerData.ytd_commission = income.ytdCommission ? parseFloat(income.ytdCommission.replace(/[^0-9.]/g, '')) : null;
          employerData.ytd_other_comp = income.ytdOtherComp ? parseFloat(income.ytdOtherComp.replace(/[^0-9.]/g, '')) : null;
          employerData.prior_year_gross_pay = income.priorYearGrossPay ? parseFloat(income.priorYearGrossPay.replace(/[^0-9.]/g, '')) : null;
          employerData.income_verified = true;
        }

        allInserts.push({
          case_id: caseId,
          lead_type: 'employment',
          source: 'manual_work_number',
          confidence_score: 1.0, // Work Number is authoritative
          status: 'verified',
          trace_run_id: traceRun?.id,
          data: employerData,
        });
        totalLeads++;
      });

      // Insert all leads
      if (allInserts.length > 0) {
        const { error } = await supabase.from('debtor_intelligence_leads').insert(allInserts);
        if (error) throw error;
      }

      // Update trace_run with lead count
      await supabase
        .from('trace_runs')
        .update({ leads_created_count: totalLeads })
        .eq('id', traceRun?.id);

      // Create Rolodex entries for employers if needed
      for (const emp of formData.employers) {
        if (!emp.selectedOrgId && emp.employerName?.trim()) {
          const { data: newOrg } = await supabase
            .from('rolodex_organizations')
            .insert({
              legal_name: emp.employerName,
              display_name: emp.employerName,
              org_type: 'employer',
              data_quality_score: 0.95,
            })
            .select('id')
            .single();

          if (newOrg && emp.addressLine1) {
            await supabase.from('rolodex_contact_methods').insert({
              owner_type: 'organization',
              owner_id: newOrg.id,
              method_type: 'address',
              value: `${emp.addressLine1}, ${emp.city}, ${emp.state} ${emp.zip}`,
              is_primary: true,
            });
          }

          if (newOrg) {
            await supabase.from('rolodex_org_roles').insert({
              organization_id: newOrg.id,
              role: 'employer_of',
              related_type: 'case',
              related_id: caseId,
            });
          }
        }
      }

      // Log research cost (billable to DEBTOR)
      const { data: userData } = await supabase.auth.getUser();
      await supabase.from('debtor_research_log').insert({
        case_id: caseId,
        research_type: 'work_number',
        performed_by: userData.user?.id || null,
        cost_dollars: formData.costDollars,
        billable_to: 'debtor',
        billed_amount: formData.billedAmount,
        results_summary: `Work Number verification: ${totalLeads} employer(s)`,
        search_params: { 
          verification_type: formData.verificationHeader.verificationType,
          employers: formData.employers.map(e => e.employerName).filter(Boolean),
        },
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

      toast.success(`Work Number results saved! ${data.totalLeads} employment record(s) added.`);
      onOpenChange?.(false);
      onSuccess?.();
    },
    onError: (error: any) => {
      console.error('Error saving Work Number results:', error);
      toast.error(error.message || 'Failed to save results');
    },
  });

  const hasEmployerData = formData.employers.some(e => e.employerName?.trim());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileCheck className="h-5 w-5" />
            The Work Number - Employment Verification
          </DialogTitle>
          <DialogDescription>
            Enter verified employment and income details from The Work Number report.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {/* Cost Header */}
          <Card className="mb-4">
            <CardContent className="pt-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
                  <Label>Bill to Debtor ($)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.billedAmount}
                    onChange={e => setFormData(prev => ({ ...prev, billedAmount: parseFloat(e.target.value) || 0 }))}
                  />
                  <p className="text-xs text-muted-foreground mt-1">Recovered from collections</p>
                </div>
                <div>
                  <Label>Verification Date</Label>
                  <Input
                    type="date"
                    value={formData.verificationHeader.verificationDate}
                    onChange={e => setFormData(prev => ({ 
                      ...prev, 
                      verificationHeader: { ...prev.verificationHeader, verificationDate: e.target.value } 
                    }))}
                  />
                </div>
                <div>
                  <Label>Reference #</Label>
                  <Input
                    value={formData.verificationHeader.verifierReferenceNumber}
                    onChange={e => setFormData(prev => ({ 
                      ...prev, 
                      verificationHeader: { ...prev.verificationHeader, verifierReferenceNumber: e.target.value } 
                    }))}
                    placeholder="TWN tracking ID"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
            <TabsList className="grid grid-cols-4 w-full">
              <TabsTrigger value="verification" className="text-xs">
                <FileCheck className="h-3 w-3 mr-1" />Verification
              </TabsTrigger>
              <TabsTrigger value="employer" className="text-xs">
                <Building2 className="h-3 w-3 mr-1" />Employer
                <Badge variant="secondary" className="ml-1 text-xs">{formData.employers.length}</Badge>
              </TabsTrigger>
              <TabsTrigger value="employment" className="text-xs">
                <Briefcase className="h-3 w-3 mr-1" />Employment
              </TabsTrigger>
              <TabsTrigger value="income" className="text-xs">
                <DollarSign className="h-3 w-3 mr-1" />Income
                {formData.incomeSummaries.length > 0 && <Badge variant="secondary" className="ml-1 text-xs">{formData.incomeSummaries.length}</Badge>}
              </TabsTrigger>
            </TabsList>

            <div className="flex-1 mt-4 overflow-y-auto pr-2" style={{ maxHeight: 'calc(90vh - 280px)' }}>
              {/* Verification Header Tab */}
              <TabsContent value="verification" className="space-y-4 mt-0">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Verification Header</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      <div className="col-span-2">
                        <Label>Subject Name (as on report)</Label>
                        <Input 
                          value={formData.verificationHeader.subjectName} 
                          onChange={e => setFormData(prev => ({ 
                            ...prev, 
                            verificationHeader: { ...prev.verificationHeader, subjectName: e.target.value } 
                          }))} 
                        />
                      </div>
                      <div>
                        <Label>SSN Last 4</Label>
                        <Input 
                          value={formData.verificationHeader.subjectSsnLast4} 
                          onChange={e => setFormData(prev => ({ 
                            ...prev, 
                            verificationHeader: { ...prev.verificationHeader, subjectSsnLast4: e.target.value } 
                          }))} 
                          maxLength={4}
                        />
                      </div>
                      <div>
                        <Label>DOB</Label>
                        <Input 
                          type="date"
                          value={formData.verificationHeader.subjectDob} 
                          onChange={e => setFormData(prev => ({ 
                            ...prev, 
                            verificationHeader: { ...prev.verificationHeader, subjectDob: e.target.value } 
                          }))} 
                        />
                      </div>
                      <div>
                        <Label>Verification Type</Label>
                        <Select 
                          value={formData.verificationHeader.verificationType}
                          onValueChange={v => setFormData(prev => ({ 
                            ...prev, 
                            verificationHeader: { ...prev.verificationHeader, verificationType: v } 
                          }))}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="EMPLOYMENT_ONLY">Employment Only</SelectItem>
                            <SelectItem value="EMPLOYMENT_AND_INCOME">Employment + Income</SelectItem>
                            <SelectItem value="SOCIAL_SERVICE">Social Service</SelectItem>
                            <SelectItem value="OTHER">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Request Reason</Label>
                        <Select 
                          value={formData.verificationHeader.requestReason}
                          onValueChange={v => setFormData(prev => ({ 
                            ...prev, 
                            verificationHeader: { ...prev.verificationHeader, requestReason: v } 
                          }))}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="employment">Employment Verification</SelectItem>
                            <SelectItem value="garnishment">Wage Garnishment</SelectItem>
                            <SelectItem value="tenancy">Tenancy Screening</SelectItem>
                            <SelectItem value="credit">Credit Decision</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <Label>Notes</Label>
                      <Textarea 
                        value={formData.verificationHeader.notes} 
                        onChange={e => setFormData(prev => ({ 
                          ...prev, 
                          verificationHeader: { ...prev.verificationHeader, notes: e.target.value } 
                        }))} 
                        placeholder="Any notes about this verification..."
                        rows={3}
                      />
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Employer Tab */}
              <TabsContent value="employer" className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">{formData.employers.length} employer(s)</span>
                  <Button type="button" size="sm" variant="outline" onClick={() => {
                    addEntry('employers', createEmptyEmployer);
                    addEntry('employmentDetails', createEmptyEmployment);
                  }}>
                    <Plus className="h-4 w-4 mr-1" />Add Employer
                  </Button>
                </div>
                {formData.employers.map((emp, idx) => (
                  <Card key={idx}>
                    <CardHeader className="pb-2">
                      <div className="flex justify-between items-center">
                        <CardTitle className="text-sm">Employer {idx + 1}</CardTitle>
                        {formData.employers.length > 1 && (
                          <Button type="button" variant="ghost" size="sm" onClick={() => {
                            removeEntry('employers', idx);
                            removeEntry('employmentDetails', idx);
                            if (formData.incomeSummaries[idx]) {
                              removeEntry('incomeSummaries', idx);
                            }
                          }}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <Label>Employer Name</Label>
                        <RolodexAutocomplete
                          type="employer"
                          onSelect={(org) => {
                            updateEntry<WNEmployer>('employers', idx, { 
                              selectedOrgId: org.id,
                              employerName: org.display_name || org.legal_name,
                            });
                            const primaryAddress = org.contact_methods?.find(cm => cm.method_type === 'address' && cm.is_primary);
                            if (primaryAddress) {
                              updateEntry<WNEmployer>('employers', idx, { addressLine1: primaryAddress.value });
                            }
                          }}
                          placeholder="Search or enter employer name..."
                        />
                        {!emp.selectedOrgId && (
                          <Input
                            className="mt-2"
                            placeholder="Or type new employer name"
                            value={emp.employerName}
                            onChange={e => updateEntry<WNEmployer>('employers', idx, { employerName: e.target.value })}
                          />
                        )}
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        <div>
                          <Label>Employer Code</Label>
                          <Input 
                            value={emp.employerCode} 
                            onChange={e => updateEntry<WNEmployer>('employers', idx, { employerCode: e.target.value })} 
                            placeholder="TWN employer code"
                          />
                        </div>
                        <div>
                          <Label>Type</Label>
                          <Select value={emp.employerType} onValueChange={v => updateEntry<WNEmployer>('employers', idx, { employerType: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="PRIVATE">Private</SelectItem>
                              <SelectItem value="GOVT">Government</SelectItem>
                              <SelectItem value="EDUCATION">Education</SelectItem>
                              <SelectItem value="NONPROFIT">Nonprofit</SelectItem>
                              <SelectItem value="OTHER">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Division/Location</Label>
                          <Input 
                            value={emp.divisionOrLocation} 
                            onChange={e => updateEntry<WNEmployer>('employers', idx, { divisionOrLocation: e.target.value })} 
                          />
                        </div>
                        <div className="col-span-2">
                          <Label>Address</Label>
                          <Input 
                            value={emp.addressLine1} 
                            onChange={e => updateEntry<WNEmployer>('employers', idx, { addressLine1: e.target.value })} 
                          />
                        </div>
                        <div>
                          <Label>City</Label>
                          <Input value={emp.city} onChange={e => updateEntry<WNEmployer>('employers', idx, { city: e.target.value })} />
                        </div>
                        <div>
                          <Label>State</Label>
                          <Input value={emp.state} onChange={e => updateEntry<WNEmployer>('employers', idx, { state: e.target.value })} maxLength={2} />
                        </div>
                        <div>
                          <Label>Phone</Label>
                          <Input value={emp.phone} onChange={e => updateEntry<WNEmployer>('employers', idx, { phone: e.target.value })} />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              {/* Employment Details Tab */}
              <TabsContent value="employment" className="space-y-4">
                {formData.employmentDetails.map((emp, idx) => (
                  <Card key={idx}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">
                        Employment Details - {formData.employers[idx]?.employerName || `Employer ${idx + 1}`}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        <div>
                          <Label>Current Job Title</Label>
                          <Input value={emp.jobTitleCurrent} onChange={e => updateEntry<WNEmployment>('employmentDetails', idx, { jobTitleCurrent: e.target.value })} />
                        </div>
                        <div>
                          <Label>Original Job Title</Label>
                          <Input value={emp.jobTitleOriginal} onChange={e => updateEntry<WNEmployment>('employmentDetails', idx, { jobTitleOriginal: e.target.value })} />
                        </div>
                        <div>
                          <Label>Status</Label>
                          <Select value={emp.employmentStatus} onValueChange={v => updateEntry<WNEmployment>('employmentDetails', idx, { employmentStatus: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="ACTIVE">Active</SelectItem>
                              <SelectItem value="INACTIVE">Inactive</SelectItem>
                              <SelectItem value="TERMINATED">Terminated</SelectItem>
                              <SelectItem value="ON_LEAVE">On Leave</SelectItem>
                              <SelectItem value="CONTRACTOR">Contractor</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Employment Type</Label>
                          <Select value={emp.employmentType} onValueChange={v => updateEntry<WNEmployment>('employmentDetails', idx, { employmentType: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="FULL_TIME">Full Time</SelectItem>
                              <SelectItem value="PART_TIME">Part Time</SelectItem>
                              <SelectItem value="TEMPORARY">Temporary</SelectItem>
                              <SelectItem value="CONTRACTOR">Contractor</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Hire Date</Label>
                          <Input type="date" value={emp.hireDate} onChange={e => updateEntry<WNEmployment>('employmentDetails', idx, { hireDate: e.target.value })} />
                        </div>
                        <div>
                          <Label>Original Hire Date</Label>
                          <Input type="date" value={emp.originalHireDate} onChange={e => updateEntry<WNEmployment>('employmentDetails', idx, { originalHireDate: e.target.value })} />
                        </div>
                        <div>
                          <Label>Most Recent Start</Label>
                          <Input type="date" value={emp.mostRecentStartDate} onChange={e => updateEntry<WNEmployment>('employmentDetails', idx, { mostRecentStartDate: e.target.value })} />
                        </div>
                        <div>
                          <Label>Termination Date</Label>
                          <Input type="date" value={emp.terminationDate} onChange={e => updateEntry<WNEmployment>('employmentDetails', idx, { terminationDate: e.target.value })} disabled={emp.employmentStatus === 'ACTIVE'} />
                        </div>
                        <div>
                          <Label>Termination Reason</Label>
                          <Input value={emp.terminationReason} onChange={e => updateEntry<WNEmployment>('employmentDetails', idx, { terminationReason: e.target.value })} disabled={emp.employmentStatus === 'ACTIVE'} />
                        </div>
                        <div>
                          <Label>Hours/Week</Label>
                          <Input value={emp.standardHoursPerWeek} onChange={e => updateEntry<WNEmployment>('employmentDetails', idx, { standardHoursPerWeek: e.target.value })} placeholder="40" />
                        </div>
                        <div>
                          <Label>Work Location City</Label>
                          <Input value={emp.workLocationCity} onChange={e => updateEntry<WNEmployment>('employmentDetails', idx, { workLocationCity: e.target.value })} />
                        </div>
                        <div>
                          <Label>Work Location State</Label>
                          <Input value={emp.workLocationState} onChange={e => updateEntry<WNEmployment>('employmentDetails', idx, { workLocationState: e.target.value })} maxLength={2} />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              {/* Income Tab */}
              <TabsContent value="income" className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">
                    {formData.incomeSummaries.length} income summary(ies)
                    {formData.verificationHeader.verificationType !== 'EMPLOYMENT_AND_INCOME' && (
                      <span className="ml-2 text-amber-600">(Income may not be available for this verification type)</span>
                    )}
                  </span>
                  <Button type="button" size="sm" variant="outline" onClick={() => addEntry('incomeSummaries', createEmptyIncomeSummary)}>
                    <Plus className="h-4 w-4 mr-1" />Add Income Summary
                  </Button>
                </div>
                {formData.incomeSummaries.map((income, idx) => (
                  <Card key={idx}>
                    <CardHeader className="pb-2">
                      <div className="flex justify-between items-center">
                        <CardTitle className="text-sm">
                          Income Summary - {formData.employers[idx]?.employerName || `Employer ${idx + 1}`}
                        </CardTitle>
                        <Button type="button" variant="ghost" size="sm" onClick={() => removeEntry('incomeSummaries', idx)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div>
                          <Label>Pay Frequency</Label>
                          <Select value={income.payFrequency} onValueChange={v => updateEntry<WNIncomeSummary>('incomeSummaries', idx, { payFrequency: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="WEEKLY">Weekly</SelectItem>
                              <SelectItem value="BIWEEKLY">Bi-Weekly</SelectItem>
                              <SelectItem value="SEMI_MONTHLY">Semi-Monthly</SelectItem>
                              <SelectItem value="MONTHLY">Monthly</SelectItem>
                              <SelectItem value="OTHER">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Pay Type</Label>
                          <Select value={income.payType} onValueChange={v => updateEntry<WNIncomeSummary>('incomeSummaries', idx, { payType: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="HOURLY">Hourly</SelectItem>
                              <SelectItem value="SALARIED">Salaried</SelectItem>
                              <SelectItem value="OTHER">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Base Pay Rate</Label>
                          <Input value={income.basePayRate} onChange={e => updateEntry<WNIncomeSummary>('incomeSummaries', idx, { basePayRate: e.target.value })} placeholder="$/hr or $/yr" />
                        </div>
                        <div>
                          <Label>Last Pay Date</Label>
                          <Input type="date" value={income.lastPayDate} onChange={e => updateEntry<WNIncomeSummary>('incomeSummaries', idx, { lastPayDate: e.target.value })} />
                        </div>
                      </div>
                      <div className="border-t pt-3">
                        <Label className="text-xs text-muted-foreground">Year-to-Date Breakdown</Label>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-2">
                          <div>
                            <Label>YTD Gross Pay</Label>
                            <Input value={income.ytdGrossPay} onChange={e => updateEntry<WNIncomeSummary>('incomeSummaries', idx, { ytdGrossPay: e.target.value })} placeholder="$" />
                          </div>
                          <div>
                            <Label>YTD Net Pay</Label>
                            <Input value={income.ytdNetPay} onChange={e => updateEntry<WNIncomeSummary>('incomeSummaries', idx, { ytdNetPay: e.target.value })} placeholder="$" />
                          </div>
                          <div>
                            <Label>YTD Hours</Label>
                            <Input value={income.ytdHoursWorked} onChange={e => updateEntry<WNIncomeSummary>('incomeSummaries', idx, { ytdHoursWorked: e.target.value })} />
                          </div>
                          <div>
                            <Label>YTD Base Pay</Label>
                            <Input value={income.ytdBasePay} onChange={e => updateEntry<WNIncomeSummary>('incomeSummaries', idx, { ytdBasePay: e.target.value })} placeholder="$" />
                          </div>
                          <div>
                            <Label>YTD Overtime</Label>
                            <Input value={income.ytdOvertimePay} onChange={e => updateEntry<WNIncomeSummary>('incomeSummaries', idx, { ytdOvertimePay: e.target.value })} placeholder="$" />
                          </div>
                          <div>
                            <Label>YTD Bonus</Label>
                            <Input value={income.ytdBonus} onChange={e => updateEntry<WNIncomeSummary>('incomeSummaries', idx, { ytdBonus: e.target.value })} placeholder="$" />
                          </div>
                          <div>
                            <Label>YTD Commission</Label>
                            <Input value={income.ytdCommission} onChange={e => updateEntry<WNIncomeSummary>('incomeSummaries', idx, { ytdCommission: e.target.value })} placeholder="$" />
                          </div>
                          <div>
                            <Label>YTD Other Comp</Label>
                            <Input value={income.ytdOtherComp} onChange={e => updateEntry<WNIncomeSummary>('incomeSummaries', idx, { ytdOtherComp: e.target.value })} placeholder="$" />
                          </div>
                        </div>
                      </div>
                      <div className="border-t pt-3">
                        <Label className="text-xs text-muted-foreground">Prior Year (if available)</Label>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-2">
                          <div>
                            <Label>Prior Yr Gross</Label>
                            <Input value={income.priorYearGrossPay} onChange={e => updateEntry<WNIncomeSummary>('incomeSummaries', idx, { priorYearGrossPay: e.target.value })} placeholder="$" />
                          </div>
                          <div>
                            <Label>Prior Yr Base</Label>
                            <Input value={income.priorYearBasePay} onChange={e => updateEntry<WNIncomeSummary>('incomeSummaries', idx, { priorYearBasePay: e.target.value })} placeholder="$" />
                          </div>
                          <div>
                            <Label>Prior Yr OT</Label>
                            <Input value={income.priorYearOvertime} onChange={e => updateEntry<WNIncomeSummary>('incomeSummaries', idx, { priorYearOvertime: e.target.value })} placeholder="$" />
                          </div>
                          <div>
                            <Label>Prior Yr Bonus</Label>
                            <Input value={income.priorYearBonus} onChange={e => updateEntry<WNIncomeSummary>('incomeSummaries', idx, { priorYearBonus: e.target.value })} placeholder="$" />
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {formData.incomeSummaries.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <DollarSign className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No income summaries added yet</p>
                    <p className="text-xs">Click "Add Income Summary" to add pay details for an employer</p>
                  </div>
                )}
              </TabsContent>
            </div>
          </Tabs>
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center pt-4 border-t">
          <div className="text-sm text-muted-foreground">
            {formData.employers.filter(e => e.employerName?.trim()).length} employer(s) with data
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || !hasEmployerData}>
              {saveMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Employment Verification'
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
