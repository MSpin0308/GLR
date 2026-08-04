import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Lock, Plus, AlertCircle, Info } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

interface EnrichCaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseData: any;
  onSave: () => void;
  initialSection?: string;
}

const US_STATES = ["AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA", "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ", "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY"];

// Field configuration - defines which fields can be added vs require change request
const FIELD_CONFIG = {
  // Locked fields - cannot be changed once set (core judgment data)
  locked: ['judgment_date', 'judgment_state', 'original_judgment_amount'],
  // Fields that require supplement/change request if already filled
  requireChangeRequest: ['debtor_first_name', 'debtor_last_name', 'debtor_ssn_full', 'debtor_ssn_last4'],
};

function FieldInput({ 
  label, 
  fieldKey, 
  value, 
  originalValue, 
  onChange, 
  type = "text", 
  placeholder = "",
  disabled = false,
  isLocked = false,
  options = [],
}: {
  label: string;
  fieldKey: string;
  value: string;
  originalValue: any;
  onChange: (key: string, value: string) => void;
  type?: string;
  placeholder?: string;
  disabled?: boolean;
  isLocked?: boolean;
  options?: { value: string; label: string }[];
}) {
  const hasOriginalValue = originalValue !== null && originalValue !== undefined && originalValue !== "" && originalValue !== false;
  const isLockedField = FIELD_CONFIG.locked.includes(fieldKey);
  const requiresChangeRequest = hasOriginalValue && FIELD_CONFIG.requireChangeRequest.includes(fieldKey);
  
  if (isLockedField && hasOriginalValue) {
    return (
      <div>
        <Label className="flex items-center gap-2 text-muted-foreground">
          {label}
          <Lock className="h-3 w-3" />
        </Label>
        <div className="mt-1 p-2 bg-muted rounded text-sm">
          {type === "date" ? new Date(originalValue).toLocaleDateString() : originalValue}
        </div>
        <p className="text-xs text-muted-foreground mt-1">This field cannot be changed. Contact support if needed.</p>
      </div>
    );
  }

  if (requiresChangeRequest) {
    return (
      <div>
        <Label className="flex items-center gap-2">
          {label}
          <Badge variant="outline" className="text-xs">Filled</Badge>
        </Label>
        <div className="mt-1 p-2 bg-muted rounded text-sm flex items-center justify-between">
          <span>{originalValue}</span>
          <Button variant="ghost" size="sm" className="h-6 text-xs" disabled>
            Request Change
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mt-1">Submit a supplement to request changes to this field.</p>
      </div>
    );
  }

  // Editable field (blank or can add)
  if (type === "select" && options.length > 0) {
    return (
      <div>
        <Label className="flex items-center gap-2">
          {label}
          {!hasOriginalValue && <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">Can Add</Badge>}
        </Label>
        <Select value={value} onValueChange={(v) => onChange(fieldKey, v)} disabled={disabled}>
          <SelectTrigger className={!hasOriginalValue ? "border-green-300" : ""}>
            <SelectValue placeholder={placeholder || `Select ${label.toLowerCase()}`} />
          </SelectTrigger>
          <SelectContent>
            {options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  if (type === "checkbox") {
    return (
      <div className="flex items-center space-x-2">
        <Checkbox
          id={fieldKey}
          checked={value === "true"}
          onCheckedChange={(checked) => onChange(fieldKey, checked ? "true" : "false")}
          disabled={disabled}
        />
        <Label htmlFor={fieldKey} className="flex items-center gap-2">
          {label}
          {!hasOriginalValue && <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">Can Add</Badge>}
        </Label>
      </div>
    );
  }

  if (type === "textarea") {
    return (
      <div>
        <Label className="flex items-center gap-2">
          {label}
          {!hasOriginalValue && <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">Can Add</Badge>}
        </Label>
        <Textarea
          value={value}
          onChange={(e) => onChange(fieldKey, e.target.value)}
          placeholder={placeholder || `Enter ${label.toLowerCase()}`}
          disabled={disabled}
          className={!hasOriginalValue ? "border-green-300" : ""}
          rows={2}
        />
      </div>
    );
  }

  return (
    <div>
      <Label className="flex items-center gap-2">
        {label}
        {!hasOriginalValue && <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">Can Add</Badge>}
      </Label>
      <Input
        type={type}
        value={value}
        onChange={(e) => onChange(fieldKey, e.target.value)}
        placeholder={placeholder || `Enter ${label.toLowerCase()}`}
        disabled={disabled}
        className={!hasOriginalValue ? "border-green-300" : ""}
      />
    </div>
  );
}

export function EnrichCaseDialog({ open, onOpenChange, caseData, onSave, initialSection = "identity" }: EnrichCaseDialogProps) {
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState(initialSection);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [changesCount, setChangesCount] = useState(0);

  // Initialize form data from case data
  useEffect(() => {
    if (caseData) {
      const initial: Record<string, string> = {};
      // Only populate fields that are empty - we're in "add only" mode
      Object.keys(caseData).forEach(key => {
        initial[key] = caseData[key]?.toString() || "";
      });
      setFormData(initial);
    }
  }, [caseData]);

  useEffect(() => {
    if (initialSection) {
      setActiveTab(initialSection);
    }
  }, [initialSection]);

  const handleFieldChange = (key: string, value: string) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  // Count fields that have been added (were empty, now have value)
  useEffect(() => {
    let count = 0;
    Object.keys(formData).forEach(key => {
      const original = caseData[key];
      const current = formData[key];
      const wasEmpty = original === null || original === undefined || original === "" || original === false;
      const nowHasValue = current !== "" && current !== "false";
      if (wasEmpty && nowHasValue) {
        count++;
      }
    });
    setChangesCount(count);
  }, [formData, caseData]);

  const handleSave = async () => {
    if (changesCount === 0) {
      toast.info("No new information to save");
      return;
    }

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Build updates - only include fields that were empty and now have value
      const updates: Record<string, any> = {};
      const addedFields: string[] = [];

      Object.keys(formData).forEach(key => {
        const original = caseData[key];
        const current = formData[key];
        const wasEmpty = original === null || original === undefined || original === "" || original === false;
        const nowHasValue = current !== "" && current !== "false";
        
        if (wasEmpty && nowHasValue) {
          // Convert types appropriately
          if (current === "true") {
            updates[key] = true;
          } else if (current === "false") {
            updates[key] = false;
          } else if (!isNaN(Number(current)) && key.includes('amount')) {
            updates[key] = parseFloat(current);
          } else {
            updates[key] = current;
          }
          addedFields.push(key.replace(/_/g, ' '));
        }
      });

      if (Object.keys(updates).length === 0) {
        toast.info("No new information to save");
        onOpenChange(false);
        return;
      }

      // Update the case
      const { error } = await supabase
        .from("cases")
        .update(updates)
        .eq("id", caseData.id);

      if (error) throw error;

      // Log to audit_log
      await supabase.from("audit_log").insert({
        user_id: user.id,
        action: "case_enriched",
        entity_type: "case",
        entity_id: caseData.id,
        old_values: null,
        new_values: updates,
      });

      // Log activity
      await supabase.from("case_activities").insert({
        case_id: caseData.id,
        activity_type: "CaseEnriched",
        description: `Client added new information: ${addedFields.slice(0, 5).join(", ")}${addedFields.length > 5 ? ` and ${addedFields.length - 5} more fields` : ""}`,
        performed_by: user.id,
        internal_only: false,
      });

      // Send notification to admin/staff
      await supabase.functions.invoke("send-notification", {
        body: {
          user_id: null, // Will be handled by the function to notify admins
          event_type: "case_enriched",
          subject: `Case ${caseData.case_number} Updated by Client`,
          body: `The client has added new information to case #${caseData.case_number}. Fields updated: ${addedFields.join(", ")}`,
          metadata: {
            case_id: caseData.id,
            case_number: caseData.case_number,
            fields_added: addedFields,
          }
        }
      });

      toast.success(`Added ${addedFields.length} new field(s) to your case`);
      onSave();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error enriching case:", error);
      toast.error(error.message || "Failed to save information");
    } finally {
      setSaving(false);
    }
  };

  const stateOptions = US_STATES.map(s => ({ value: s, label: s }));
  const maritalStatusOptions = [
    { value: "single", label: "Single" },
    { value: "married", label: "Married" },
    { value: "divorced", label: "Divorced" },
    { value: "widowed", label: "Widowed" },
    { value: "separated", label: "Separated" },
  ];
  const industryOptions = [
    { value: "construction", label: "Construction" },
    { value: "healthcare", label: "Healthcare" },
    { value: "retail", label: "Retail" },
    { value: "food_service", label: "Food Service" },
    { value: "transportation", label: "Transportation" },
    { value: "manufacturing", label: "Manufacturing" },
    { value: "technology", label: "Technology" },
    { value: "finance", label: "Finance" },
    { value: "other", label: "Other" },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col p-0">
        <div className="p-6 pb-0 flex-shrink-0">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Add Information to Case #{caseData?.case_number}
            </DialogTitle>
            <DialogDescription>
              Add new details you've learned about the debtor. This helps us locate assets and collect your judgment faster.
            </DialogDescription>
          </DialogHeader>

          <Alert className="bg-primary/5 border-primary/20 mt-4">
            <Info className="h-4 w-4" />
            <AlertDescription className="text-sm">
              <strong>Add-Only Mode:</strong> You can add information to empty fields (shown with green borders). 
              Existing information cannot be deleted. To correct existing data, use the "Submit Additional Information" form on the case details page.
            </AlertDescription>
          </Alert>

          {changesCount > 0 && (
            <div className="flex items-center gap-2 text-sm text-primary mt-3">
              <Badge>{changesCount}</Badge>
              <span>new field(s) will be added</span>
            </div>
          )}
        </div>

        <div className="flex-1 min-h-0 px-6 mt-4">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
            <TabsList className="grid grid-cols-6 w-full flex-shrink-0">
              <TabsTrigger value="identity">Identity</TabsTrigger>
              <TabsTrigger value="address">Address</TabsTrigger>
              <TabsTrigger value="employment">Employment</TabsTrigger>
              <TabsTrigger value="financial">Financial</TabsTrigger>
              <TabsTrigger value="relationships">Relationships</TabsTrigger>
              <TabsTrigger value="other">Other</TabsTrigger>
            </TabsList>

            <div className="flex-1 min-h-0 mt-4 overflow-y-auto pr-2">
              <TabsContent value="identity" className="space-y-4 mt-0 pb-4">
                <div className="grid grid-cols-2 gap-4">
                  <FieldInput label="Middle Name" fieldKey="debtor_middle_name" value={formData.debtor_middle_name || ""} originalValue={caseData.debtor_middle_name} onChange={handleFieldChange} />
                  <FieldInput label="Name Suffix" fieldKey="debtor_name_suffix" value={formData.debtor_name_suffix || ""} originalValue={caseData.debtor_name_suffix} onChange={handleFieldChange} placeholder="Jr, Sr, III, etc." />
                  <FieldInput label="Maiden Name" fieldKey="debtor_maiden_name" value={formData.debtor_maiden_name || ""} originalValue={caseData.debtor_maiden_name} onChange={handleFieldChange} />
                  <FieldInput label="Nicknames" fieldKey="debtor_nicknames" value={formData.debtor_nicknames || ""} originalValue={caseData.debtor_nicknames} onChange={handleFieldChange} />
                  <FieldInput label="Former Names" fieldKey="debtor_former_names" value={formData.debtor_former_names || ""} originalValue={caseData.debtor_former_names} onChange={handleFieldChange} />
                  <FieldInput label="Date of Birth" fieldKey="debtor_dob" value={formData.debtor_dob?.split('T')[0] || ""} originalValue={caseData.debtor_dob} onChange={handleFieldChange} type="date" />
                  <FieldInput label="Approximate Age" fieldKey="debtor_age_or_status" value={formData.debtor_age_or_status || ""} originalValue={caseData.debtor_age_or_status} onChange={handleFieldChange} placeholder="e.g., mid-40s" />
                  <FieldInput label="Driver License #" fieldKey="debtor_dl_number" value={formData.debtor_dl_number || ""} originalValue={caseData.debtor_dl_number} onChange={handleFieldChange} />
                  <FieldInput label="DL State" fieldKey="debtor_dl_state" value={formData.debtor_dl_state || ""} originalValue={caseData.debtor_dl_state} onChange={handleFieldChange} type="select" options={stateOptions} />
                  <FieldInput label="Email" fieldKey="debtor_email" value={formData.debtor_email || ""} originalValue={caseData.debtor_email} onChange={handleFieldChange} type="email" />
                  <FieldInput label="Phone" fieldKey="debtor_phone" value={formData.debtor_phone || ""} originalValue={caseData.debtor_phone} onChange={handleFieldChange} />
                </div>
              </TabsContent>

              <TabsContent value="address" className="space-y-4 mt-0 pb-4">
                <div className="grid grid-cols-2 gap-4">
                  <FieldInput label="Address Line 2" fieldKey="debtor_address_line2" value={formData.debtor_address_line2 || ""} originalValue={caseData.debtor_address_line2} onChange={handleFieldChange} />
                  <FieldInput label="County" fieldKey="debtor_county" value={formData.debtor_county || ""} originalValue={caseData.debtor_county} onChange={handleFieldChange} />
                  <FieldInput label="P.O. Boxes" fieldKey="debtor_po_boxes" value={formData.debtor_po_boxes || ""} originalValue={caseData.debtor_po_boxes} onChange={handleFieldChange} />
                  <FieldInput label="Cities They Travel/Work" fieldKey="cities_debtor_travels_works" value={formData.cities_debtor_travels_works || ""} originalValue={caseData.cities_debtor_travels_works} onChange={handleFieldChange} />
                  <FieldInput label="Known Landlord" fieldKey="known_landlord_names" value={formData.known_landlord_names || ""} originalValue={caseData.known_landlord_names} onChange={handleFieldChange} />
                  <FieldInput label="Service of Process Address" fieldKey="service_of_process_address" value={formData.service_of_process_address || ""} originalValue={caseData.service_of_process_address} onChange={handleFieldChange} />
                  <FieldInput label="Original Contract Address" fieldKey="original_contract_address" value={formData.original_contract_address || ""} originalValue={caseData.original_contract_address} onChange={handleFieldChange} />
                </div>
              </TabsContent>

              <TabsContent value="employment" className="space-y-4 mt-0 pb-4">
                <div className="grid grid-cols-2 gap-4">
                  <FieldInput label="Employer Name" fieldKey="employer_name" value={formData.employer_name || ""} originalValue={caseData.employer_name} onChange={handleFieldChange} />
                  <FieldInput label="Employer Address" fieldKey="employer_address" value={formData.employer_address || ""} originalValue={caseData.employer_address} onChange={handleFieldChange} />
                  <FieldInput label="Employer Phone" fieldKey="employer_phone" value={formData.employer_phone || ""} originalValue={caseData.employer_phone} onChange={handleFieldChange} />
                  <FieldInput label="Employment Dates" fieldKey="employment_dates_approximate" value={formData.employment_dates_approximate || ""} originalValue={caseData.employment_dates_approximate} onChange={handleFieldChange} placeholder="e.g., 2020-present" />
                  <FieldInput label="Industry" fieldKey="debtor_industry" value={formData.debtor_industry || ""} originalValue={caseData.debtor_industry} onChange={handleFieldChange} type="select" options={industryOptions} />
                  <FieldInput label="Certifications" fieldKey="debtor_certifications" value={formData.debtor_certifications || ""} originalValue={caseData.debtor_certifications} onChange={handleFieldChange} placeholder="e.g., CDL, nursing license" />
                  <FieldInput label="Work Schedule" fieldKey="debtor_work_schedule" value={formData.debtor_work_schedule || ""} originalValue={caseData.debtor_work_schedule} onChange={handleFieldChange} placeholder="e.g., Mon-Fri 9-5" />
                  <FieldInput label="Work Locations" fieldKey="debtor_work_locations" value={formData.debtor_work_locations || ""} originalValue={caseData.debtor_work_locations} onChange={handleFieldChange} />
                  <FieldInput label="Coworker Names" fieldKey="debtor_coworker_names" value={formData.debtor_coworker_names || ""} originalValue={caseData.debtor_coworker_names} onChange={handleFieldChange} />
                  <FieldInput label="Uniform Description" fieldKey="uniform_description" value={formData.uniform_description || ""} originalValue={caseData.uniform_description} onChange={handleFieldChange} placeholder="e.g., wears scrubs, company logo shirt" />
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="is_gig_worker"
                    checked={formData.is_gig_worker === "true"}
                    onCheckedChange={(checked) => handleFieldChange("is_gig_worker", checked ? "true" : "false")}
                  />
                  <Label htmlFor="is_gig_worker">Is a gig worker (Uber, DoorDash, etc.)</Label>
                </div>
              </TabsContent>

              <TabsContent value="financial" className="space-y-4 mt-0 pb-4">
                <div className="grid grid-cols-2 gap-4">
                  <FieldInput label="Known Bank" fieldKey="known_bank_name" value={formData.known_bank_name || ""} originalValue={caseData.known_bank_name} onChange={handleFieldChange} />
                  <FieldInput label="Direct Deposit Bank" fieldKey="direct_deposit_bank" value={formData.direct_deposit_bank || ""} originalValue={caseData.direct_deposit_bank} onChange={handleFieldChange} />
                  <FieldInput label="Bounced Check Bank" fieldKey="bounced_check_bank" value={formData.bounced_check_bank || ""} originalValue={caseData.bounced_check_bank} onChange={handleFieldChange} />
                  <FieldInput label="Payment App Usernames" fieldKey="payment_app_usernames" value={formData.payment_app_usernames || ""} originalValue={caseData.payment_app_usernames} onChange={handleFieldChange} placeholder="Venmo, CashApp, PayPal" />
                </div>
                <h4 className="font-medium mt-4">Vehicles</h4>
                <div className="grid grid-cols-2 gap-4">
                  <FieldInput label="Vehicle Description" fieldKey="vehicle_description" value={formData.vehicle_description || ""} originalValue={caseData.vehicle_description} onChange={handleFieldChange} placeholder="Year, make, model" />
                  <FieldInput label="Vehicle Color" fieldKey="vehicle_color" value={formData.vehicle_color || ""} originalValue={caseData.vehicle_color} onChange={handleFieldChange} />
                  <FieldInput label="License Plate" fieldKey="vehicle_license_plate" value={formData.vehicle_license_plate || ""} originalValue={caseData.vehicle_license_plate} onChange={handleFieldChange} />
                  <FieldInput label="Recreational Vehicles" fieldKey="recreational_vehicles" value={formData.recreational_vehicles || ""} originalValue={caseData.recreational_vehicles} onChange={handleFieldChange} placeholder="Boats, RVs, ATVs" />
                  <FieldInput label="Commercial Vehicles" fieldKey="commercial_vehicles" value={formData.commercial_vehicles || ""} originalValue={caseData.commercial_vehicles} onChange={handleFieldChange} />
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="drives_for_work"
                    checked={formData.drives_for_work === "true"}
                    onCheckedChange={(checked) => handleFieldChange("drives_for_work", checked ? "true" : "false")}
                  />
                  <Label htmlFor="drives_for_work">Drives for work (delivery, trucking, etc.)</Label>
                </div>
              </TabsContent>

              <TabsContent value="relationships" className="space-y-4 mt-0 pb-4">
                <div className="grid grid-cols-2 gap-4">
                  <FieldInput label="Marital Status" fieldKey="debtor_marital_status" value={formData.debtor_marital_status || ""} originalValue={caseData.debtor_marital_status} onChange={handleFieldChange} type="select" options={maritalStatusOptions} />
                  <FieldInput label="Spouse Name" fieldKey="debtor_spouse_name" value={formData.debtor_spouse_name || ""} originalValue={caseData.debtor_spouse_name} onChange={handleFieldChange} />
                  <FieldInput label="Ex-Spouse Name" fieldKey="debtor_ex_spouse_name" value={formData.debtor_ex_spouse_name || ""} originalValue={caseData.debtor_ex_spouse_name} onChange={handleFieldChange} />
                  <FieldInput label="Parents Names" fieldKey="debtor_parents_names" value={formData.debtor_parents_names || ""} originalValue={caseData.debtor_parents_names} onChange={handleFieldChange} />
                  <FieldInput label="Adult Children" fieldKey="debtor_adult_children" value={formData.debtor_adult_children || ""} originalValue={caseData.debtor_adult_children} onChange={handleFieldChange} />
                  <FieldInput label="Roommates" fieldKey="debtor_roommates" value={formData.debtor_roommates || ""} originalValue={caseData.debtor_roommates} onChange={handleFieldChange} />
                  <FieldInput label="Loan Cosigners" fieldKey="loan_cosigners" value={formData.loan_cosigners || ""} originalValue={caseData.loan_cosigners} onChange={handleFieldChange} />
                  <FieldInput label="Property Co-owners" fieldKey="property_coowners" value={formData.property_coowners || ""} originalValue={caseData.property_coowners} onChange={handleFieldChange} />
                  <FieldInput label="Known Associates" fieldKey="debtor_known_associates" value={formData.debtor_known_associates || ""} originalValue={caseData.debtor_known_associates} onChange={handleFieldChange} type="textarea" />
                </div>
              </TabsContent>

              <TabsContent value="other" className="space-y-4 mt-0 pb-4">
                <h4 className="font-medium">Information Recency</h4>
                <p className="text-sm text-muted-foreground mb-2">Help us understand how current your information is.</p>
                <div className="grid grid-cols-2 gap-4">
                  <FieldInput 
                    label="Address Last Verified Date" 
                    fieldKey="address_last_verified_date" 
                    value={formData.address_last_verified_date?.split('T')[0] || ""} 
                    originalValue={caseData.address_last_verified_date} 
                    onChange={handleFieldChange} 
                    type="date"
                    placeholder="When did you last confirm this address?"
                  />
                  <FieldInput 
                    label="Employment Last Verified Date" 
                    fieldKey="employment_last_verified_date" 
                    value={formData.employment_last_verified_date?.split('T')[0] || ""} 
                    originalValue={caseData.employment_last_verified_date} 
                    onChange={handleFieldChange} 
                    type="date"
                    placeholder="When did you last confirm employment?"
                  />
                  <FieldInput 
                    label="Information Source" 
                    fieldKey="info_source" 
                    value={formData.info_source || ""} 
                    originalValue={caseData.info_source} 
                    onChange={handleFieldChange} 
                    type="select"
                    options={[
                      { value: "personal_knowledge", label: "Personal Knowledge" },
                      { value: "court_records", label: "Court Records" },
                      { value: "skip_trace", label: "Skip Trace" },
                      { value: "social_media", label: "Social Media" },
                      { value: "business_records", label: "Business Records" },
                      { value: "other", label: "Other" },
                    ]}
                  />
                </div>

                <h4 className="font-medium mt-6">Social Media</h4>
                <div className="grid grid-cols-2 gap-4">
                  <FieldInput label="Facebook URL" fieldKey="debtor_facebook_url" value={formData.debtor_facebook_url || ""} originalValue={caseData.debtor_facebook_url} onChange={handleFieldChange} />
                  <FieldInput label="LinkedIn URL" fieldKey="debtor_linkedin_url" value={formData.debtor_linkedin_url || ""} originalValue={caseData.debtor_linkedin_url} onChange={handleFieldChange} />
                  <FieldInput label="Instagram Handle" fieldKey="debtor_instagram_handle" value={formData.debtor_instagram_handle || ""} originalValue={caseData.debtor_instagram_handle} onChange={handleFieldChange} />
                  <FieldInput label="Other Social Media" fieldKey="debtor_other_social" value={formData.debtor_other_social || ""} originalValue={caseData.debtor_other_social} onChange={handleFieldChange} />
                </div>
                
                <h4 className="font-medium mt-6">Business Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center space-x-2 col-span-2">
                    <Checkbox
                      id="debtor_owns_business"
                      checked={formData.debtor_owns_business === "true"}
                      onCheckedChange={(checked) => handleFieldChange("debtor_owns_business", checked ? "true" : "false")}
                    />
                    <Label htmlFor="debtor_owns_business">Debtor owns or operates a business</Label>
                  </div>
                  <FieldInput label="Business Name" fieldKey="debtor_business_name" value={formData.debtor_business_name || ""} originalValue={caseData.debtor_business_name} onChange={handleFieldChange} />
                  <FieldInput label="Business Phone" fieldKey="debtor_business_phone" value={formData.debtor_business_phone || ""} originalValue={caseData.debtor_business_phone} onChange={handleFieldChange} />
                  <FieldInput label="Business Website" fieldKey="debtor_business_website" value={formData.debtor_business_website || ""} originalValue={caseData.debtor_business_website} onChange={handleFieldChange} />
                  <FieldInput label="Business Address" fieldKey="debtor_business_address" value={formData.debtor_business_address || ""} originalValue={caseData.debtor_business_address} onChange={handleFieldChange} />
                </div>

                <h4 className="font-medium mt-6">Behavioral/Habits</h4>
                <div className="grid grid-cols-2 gap-4">
                  <FieldInput label="Hobbies/Interests" fieldKey="known_hobbies" value={formData.known_hobbies || ""} originalValue={caseData.known_hobbies} onChange={handleFieldChange} />
                  <FieldInput label="Favorite Locations" fieldKey="favorite_locations" value={formData.favorite_locations || ""} originalValue={caseData.favorite_locations} onChange={handleFieldChange} />
                  <FieldInput label="Gym Memberships" fieldKey="gym_memberships" value={formData.gym_memberships || ""} originalValue={caseData.gym_memberships} onChange={handleFieldChange} />
                  <FieldInput label="Organizations/Churches" fieldKey="organizations_churches" value={formData.organizations_churches || ""} originalValue={caseData.organizations_churches} onChange={handleFieldChange} />
                  <FieldInput label="Children's Schools" fieldKey="children_schools" value={formData.children_schools || ""} originalValue={caseData.children_schools} onChange={handleFieldChange} />
                  <FieldInput label="Travel Patterns" fieldKey="known_travel_patterns" value={formData.known_travel_patterns || ""} originalValue={caseData.known_travel_patterns} onChange={handleFieldChange} />
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>

        <div className="p-6 pt-4 border-t flex-shrink-0">
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving || changesCount === 0}>
              {saving ? "Saving..." : `Save ${changesCount} Field(s)`}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
