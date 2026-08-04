import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { User, ChevronDown, Home, Briefcase, Car, Building, AlertTriangle, MapPin, Shield, Heart, FileText, DollarSign, Share2, Activity, Scale, Clock, Check, Circle, Edit2, Save, X, Plus, Phone } from "lucide-react";
import { useState } from "react";
import { SSNDisplay, SSNInput } from "@/components/ui/ssn-input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface DebtorSubmittedIdentityCardProps {
  caseData: any;
  isAdmin?: boolean;
  onUpdate?: () => void;
}

// Display component for a single field - shows filled/unfilled status
function FieldDisplay({ label, value, className = "" }: { label: string; value: any; className?: string }) {
  const displayValue = value === true ? "Yes" : value === false ? "No" : value;
  const isFilled = displayValue !== null && displayValue !== undefined && displayValue !== "" && displayValue !== "-";
  
  return (
    <div className={`flex items-start gap-2 ${className}`}>
      {isFilled ? (
        <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
      ) : (
        <Circle className="h-4 w-4 text-muted-foreground/40 mt-0.5 flex-shrink-0" />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-muted-foreground text-xs uppercase truncate">{label}</p>
        <p className={`font-medium text-sm ${!isFilled ? 'text-muted-foreground italic' : ''}`}>
          {isFilled ? displayValue : "Not provided"}
        </p>
      </div>
    </div>
  );
}

// Editable field component
function EditableField({ 
  label, 
  value, 
  fieldKey, 
  onChange, 
  type = "text",
  options = []
}: { 
  label: string; 
  value: any; 
  fieldKey: string;
  onChange: (key: string, value: any) => void;
  type?: "text" | "date" | "select";
  options?: { value: string; label: string }[];
}) {
  if (type === "select") {
    return (
      <div className="space-y-1">
        <Label className="text-xs">{label}</Label>
        <Select value={value || ""} onValueChange={(v) => onChange(fieldKey, v)}>
          <SelectTrigger className="h-8 text-sm">
            <SelectValue placeholder={`Select ${label.toLowerCase()}`} />
          </SelectTrigger>
          <SelectContent>
            {options.map(opt => (
              <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Input 
        type={type}
        value={value || ""} 
        onChange={(e) => onChange(fieldKey, e.target.value)}
        className="h-8 text-sm"
      />
    </div>
  );
}

// Section header component with optional Add button
function SectionHeader({ icon: Icon, title, open, onToggle, filledCount, totalCount, onAddClick, canAdd, isEditing }: { 
  icon: any; 
  title: string; 
  open: boolean; 
  onToggle: () => void;
  filledCount?: number;
  totalCount?: number;
  onAddClick?: () => void;
  canAdd?: boolean;
  isEditing?: boolean;
}) {
  const hasEmptyFields = filledCount !== undefined && totalCount !== undefined && filledCount < totalCount;
  
  return (
    <div className="flex items-center gap-2 w-full py-2 px-3 bg-muted/50 rounded-md">
      <CollapsibleTrigger 
        onClick={onToggle}
        className="flex items-center gap-2 flex-1 hover:bg-muted/80 rounded transition-colors"
      >
        <Icon className="h-4 w-4 text-primary" />
        <span className="font-medium text-sm">{title}</span>
        {totalCount !== undefined && (
          <Badge variant={filledCount && filledCount > 0 ? "default" : "secondary"} className="text-xs ml-auto mr-2">
            {filledCount || 0}/{totalCount}
          </Badge>
        )}
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </CollapsibleTrigger>
      {canAdd && hasEmptyFields && !isEditing && (
        <Button 
          variant="ghost" 
          size="sm" 
          className="h-6 px-2 text-xs text-primary hover:text-primary"
          onClick={(e) => {
            e.stopPropagation();
            onAddClick?.();
          }}
        >
          <Plus className="h-3 w-3 mr-1" />
          Add
        </Button>
      )}
    </div>
  );
}

function parseNameParts(fullName: string): { first: string; middle: string; last: string } {
  if (!fullName) return { first: "", middle: "", last: "" };
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return { first: parts[0], middle: "", last: "" };
  if (parts.length === 2) return { first: parts[0], middle: "", last: parts[1] };
  return { first: parts[0], middle: parts.slice(1, -1).join(" "), last: parts[parts.length - 1] };
}

// Helper to count filled fields
function countFilled(...values: any[]): number {
  return values.filter(v => v !== null && v !== undefined && v !== "" && v !== false).length;
}

const US_STATES = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA",
  "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD",
  "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ",
  "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC",
  "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY"
];

const INFO_SOURCES = [
  { value: "personal_knowledge", label: "Personal Knowledge" },
  { value: "court_records", label: "Court Records" },
  { value: "skip_trace", label: "Skip Trace" },
  { value: "social_media", label: "Social Media" },
  { value: "other", label: "Other" },
];

export function DebtorSubmittedIdentityCard({ caseData, isAdmin = false, onUpdate }: DebtorSubmittedIdentityCardProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // Form data for editing
  const [formData, setFormData] = useState<Record<string, any>>({});

  // Initialize form data when entering edit mode
  const startEditing = () => {
    setFormData({
      address_last_verified_date: caseData.address_last_verified_date || "",
      employment_last_verified_date: caseData.employment_last_verified_date || "",
      info_source: caseData.info_source || "",
      debtor_first_name: caseData.debtor_first_name || parseNameParts(caseData.debtor_name).first,
      debtor_middle_name: caseData.debtor_middle_name || parseNameParts(caseData.debtor_name).middle,
      debtor_last_name: caseData.debtor_last_name || parseNameParts(caseData.debtor_name).last,
      debtor_dob: caseData.debtor_dob || "",
      debtor_ssn_full: caseData.debtor_ssn_full || "",
      debtor_dl_number: caseData.debtor_dl_number || "",
      debtor_dl_state: caseData.debtor_dl_state || "",
      debtor_email: caseData.debtor_email || "",
      debtor_phone: caseData.debtor_phone || "",
      debtor_address_line1: caseData.debtor_address_line1 || "",
      debtor_address_line2: caseData.debtor_address_line2 || "",
      debtor_city: caseData.debtor_city || "",
      debtor_state: caseData.debtor_state || "",
      debtor_zip_code: caseData.debtor_zip_code || "",
      debtor_county: caseData.debtor_county || "",
      employer_name: caseData.employer_name || "",
      employer_address: caseData.employer_address || "",
      employer_phone: caseData.employer_phone || "",
      debtor_business_name: caseData.debtor_business_name || "",
      debtor_business_type: caseData.debtor_business_type || "",
      debtor_business_ein: caseData.debtor_business_ein || "",
      vehicle_description: caseData.vehicle_description || "",
      vehicle_license_plate: caseData.vehicle_license_plate || "",
      known_bank_name: caseData.known_bank_name || "",
      direct_deposit_bank: caseData.direct_deposit_bank || "",
      debtor_facebook_url: caseData.debtor_facebook_url || "",
      debtor_linkedin_url: caseData.debtor_linkedin_url || "",
      debtor_instagram_handle: caseData.debtor_instagram_handle || "",
      debtor_spouse_name: caseData.debtor_spouse_name || "",
      debtor_marital_status: caseData.debtor_marital_status || "",
    });
    setEditing(true);
  };

  const handleFieldChange = (key: string, value: any) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Build update object with only changed fields
      const updates: Record<string, any> = {};
      const oldValues: Record<string, any> = {};

      Object.entries(formData).forEach(([key, value]) => {
        const originalValue = caseData[key];
        if (value !== originalValue && value !== "") {
          updates[key] = value;
          oldValues[key] = originalValue;
        }
      });

      // Also update debtor_name if name parts changed
      if (updates.debtor_first_name || updates.debtor_middle_name || updates.debtor_last_name) {
        const fullName = [
          formData.debtor_first_name,
          formData.debtor_middle_name,
          formData.debtor_last_name
        ].filter(Boolean).join(" ");
        updates.debtor_name = fullName;
      }

      if (Object.keys(updates).length === 0) {
        toast.info("No changes to save");
        setEditing(false);
        return;
      }

      // Update the case
      const { error } = await supabase
        .from("cases")
        .update(updates)
        .eq("id", caseData.id);

      if (error) throw error;

      // Log to audit_log
      const { data: { user } } = await supabase.auth.getUser();
      await supabase.from("audit_log").insert({
        user_id: user?.id,
        action: "admin_edit_submitted",
        entity_type: "cases",
        entity_id: caseData.id,
        old_values: oldValues,
        new_values: updates,
      });

      toast.success("Case updated successfully");
      setEditing(false);
      onUpdate?.();
    } catch (error: any) {
      console.error("Error saving:", error);
      toast.error("Failed to save changes");
    } finally {
      setSaving(false);
    }
  };

  // Section open states - all collapsed by default
  const [sectionsOpen, setSectionsOpen] = useState({
    recency: false,
    identity: false,
    contact: false,
    address: false,
    employment: false,
    business: false,
    vehicles: false,
    financial: false,
    social: false,
    relationships: false,
    behavioral: false,
    legal: false,
  });

  const toggleSection = (section: keyof typeof sectionsOpen) => {
    setSectionsOpen(prev => ({ ...prev, [section]: !prev[section] }));
  };

  // Get known associates
  const knownAssociates = caseData.known_associates || {};
  const previousAddresses = caseData.previous_addresses || [];
  const businessOfficers = caseData.debtor_business_officers || [];

  // Format address for display
  const formatAddress = () => {
    const parts = [
      caseData.debtor_address_line1,
      caseData.debtor_address_line2,
      caseData.debtor_city,
      caseData.debtor_state,
      caseData.debtor_zip_code
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(", ") : null;
  };

  // Calculate completeness
  const totalFields = 85; // Approximate total fields
  const filledFields = countFilled(
    caseData.debtor_first_name, caseData.debtor_last_name, caseData.debtor_dob,
    caseData.debtor_ssn_full || caseData.debtor_ssn_last4, caseData.debtor_dl_number,
    caseData.debtor_address_line1, caseData.debtor_city, caseData.debtor_state,
    caseData.employer_name || caseData.employer_address,
    caseData.debtor_facebook_url, caseData.debtor_linkedin_url,
    caseData.known_bank_name, caseData.vehicle_description,
    caseData.debtor_spouse_name, caseData.info_source
  );
  const completenessPercent = Math.round((filledFields / 15) * 100);

  return (
    <Card className={`border-l-4 ${editing ? 'border-l-orange-500' : 'border-l-blue-500'}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Debtor Identity - As Submitted
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {completenessPercent}% Complete
            </Badge>
            {editing ? (
              <>
                <Button size="sm" variant="outline" onClick={() => setEditing(false)} disabled={saving}>
                  <X className="h-4 w-4 mr-1" /> Cancel
                </Button>
                <Button size="sm" onClick={handleSave} disabled={saving}>
                  <Save className="h-4 w-4 mr-1" /> {saving ? "Saving..." : "Save"}
                </Button>
              </>
            ) : isAdmin ? (
              <Button size="sm" variant="outline" onClick={startEditing}>
                <Edit2 className="h-4 w-4 mr-1" /> Edit
              </Button>
            ) : (
              <Badge variant="outline" className="text-blue-600 border-blue-600">Read Only</Badge>
            )}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {editing ? "Editing submitted information - changes will be logged" : "Original information submitted by the client"}
        </p>
      </CardHeader>
      <CardContent className="space-y-3">

        {/* Information Recency Section */}
        <Collapsible open={sectionsOpen.recency}>
          <SectionHeader 
            icon={Clock} 
            title="Information Recency" 
            open={sectionsOpen.recency} 
            onToggle={() => toggleSection('recency')}
            filledCount={countFilled(caseData.address_last_verified_date, caseData.employment_last_verified_date, caseData.info_source, caseData.information_age_estimate)}
            totalCount={4}
            canAdd={isAdmin}
            isEditing={editing}
            onAddClick={startEditing}
          />
          <CollapsibleContent className="pt-3">
            {editing ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <EditableField label="Address Last Verified" value={formData.address_last_verified_date} fieldKey="address_last_verified_date" onChange={handleFieldChange} type="date" />
                <EditableField label="Employment Last Verified" value={formData.employment_last_verified_date} fieldKey="employment_last_verified_date" onChange={handleFieldChange} type="date" />
                <EditableField label="Information Source" value={formData.info_source} fieldKey="info_source" onChange={handleFieldChange} type="select" options={INFO_SOURCES} />
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <FieldDisplay label="Address Last Verified" value={caseData.address_last_verified_date ? new Date(caseData.address_last_verified_date).toLocaleDateString() : null} />
                <FieldDisplay label="Employment Last Verified" value={caseData.employment_last_verified_date ? new Date(caseData.employment_last_verified_date).toLocaleDateString() : null} />
                <FieldDisplay label="Information Source" value={caseData.info_source?.replace(/_/g, ' ')} className="capitalize" />
                <FieldDisplay label="Information Age" value={caseData.information_age_estimate?.replace(/_/g, ' ')} className="capitalize" />
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>

        {/* Identity Section */}
        <Collapsible open={sectionsOpen.identity}>
          <SectionHeader 
            icon={User} 
            title="Personal Identifiers" 
            open={sectionsOpen.identity} 
            onToggle={() => toggleSection('identity')}
            filledCount={countFilled(caseData.debtor_first_name, caseData.debtor_middle_name, caseData.debtor_last_name, caseData.debtor_name_suffix, caseData.debtor_dob, caseData.debtor_ssn_full || caseData.debtor_ssn_last4, caseData.debtor_dl_number, caseData.debtor_maiden_name, caseData.debtor_nicknames)}
            totalCount={9}
            canAdd={isAdmin}
            isEditing={editing}
            onAddClick={startEditing}
          />
          <CollapsibleContent className="pt-3">
            {editing ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <EditableField label="First Name" value={formData.debtor_first_name} fieldKey="debtor_first_name" onChange={handleFieldChange} />
                <EditableField label="Middle Name" value={formData.debtor_middle_name} fieldKey="debtor_middle_name" onChange={handleFieldChange} />
                <EditableField label="Last Name" value={formData.debtor_last_name} fieldKey="debtor_last_name" onChange={handleFieldChange} />
                <EditableField label="DOB" value={formData.debtor_dob} fieldKey="debtor_dob" onChange={handleFieldChange} type="date" />
                <div className="space-y-1">
                  <Label className="text-xs">SSN (Full)</Label>
                  <SSNInput value={formData.debtor_ssn_full} onChange={(v) => handleFieldChange("debtor_ssn_full", v)} />
                </div>
                <EditableField label="Driver License" value={formData.debtor_dl_number} fieldKey="debtor_dl_number" onChange={handleFieldChange} />
                <EditableField 
                  label="DL State" 
                  value={formData.debtor_dl_state} 
                  fieldKey="debtor_dl_state" 
                  onChange={handleFieldChange} 
                  type="select"
                  options={US_STATES.map(s => ({ value: s, label: s }))}
                />
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                <FieldDisplay label="First Name" value={caseData.debtor_first_name || parseNameParts(caseData.debtor_name).first} />
                <FieldDisplay label="Middle Name" value={caseData.debtor_middle_name || parseNameParts(caseData.debtor_name).middle} />
                <FieldDisplay label="Last Name" value={caseData.debtor_last_name || parseNameParts(caseData.debtor_name).last} />
                <FieldDisplay label="Suffix" value={caseData.debtor_name_suffix} />
                <FieldDisplay label="Maiden Name" value={caseData.debtor_maiden_name} />
                <FieldDisplay label="Nicknames" value={caseData.debtor_nicknames} />
                <FieldDisplay label="Former Names" value={caseData.debtor_former_names} />
                <FieldDisplay label="DOB" value={caseData.debtor_dob ? new Date(caseData.debtor_dob).toLocaleDateString() : null} />
                <FieldDisplay label="Approximate Age" value={caseData.debtor_age_or_status} />
                <div>
                  <div className="flex items-start gap-2">
                    {(caseData.debtor_ssn_full || caseData.debtor_ssn_last4) ? (
                      <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                    ) : (
                      <Circle className="h-4 w-4 text-muted-foreground/40 mt-0.5 flex-shrink-0" />
                    )}
                    <div>
                      <p className="text-muted-foreground text-xs uppercase">SSN</p>
                      <div className="font-medium text-sm">
                        {caseData.debtor_ssn_full ? (
                          <SSNDisplay ssn={caseData.debtor_ssn_full} canReveal={true} />
                        ) : caseData.debtor_ssn_last4 ? (
                          <span className="font-mono">***-**-{caseData.debtor_ssn_last4}</span>
                        ) : (
                          <span className="text-muted-foreground italic">Not provided</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                <FieldDisplay label="Driver License" value={caseData.debtor_dl_number ? `${caseData.debtor_dl_number} (${caseData.debtor_dl_state || '?'})` : null} />
                {caseData.debtor_aliases?.length > 0 && (
                  <div className="col-span-2 md:col-span-3">
                    <div className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-muted-foreground text-xs uppercase">Aliases</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {(Array.isArray(caseData.debtor_aliases) ? caseData.debtor_aliases : typeof caseData.debtor_aliases === 'string' && caseData.debtor_aliases ? caseData.debtor_aliases.split(',').map((s:string)=>s.trim()) : []).map((alias: string) => (
                            <Badge key={alias} variant="secondary" className="text-xs">{alias}</Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>

        {/* Contact Section */}
        <Collapsible open={sectionsOpen.contact}>
          <SectionHeader 
            icon={Phone} 
            title="Contact Information" 
            open={sectionsOpen.contact} 
            onToggle={() => toggleSection('contact')}
            filledCount={countFilled(caseData.debtor_email, caseData.debtor_phone)}
            totalCount={2}
            canAdd={isAdmin}
            isEditing={editing}
            onAddClick={startEditing}
          />
          <CollapsibleContent className="pt-3">
            {editing ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <EditableField label="Email" value={formData.debtor_email} fieldKey="debtor_email" onChange={handleFieldChange} />
                <EditableField label="Phone" value={formData.debtor_phone} fieldKey="debtor_phone" onChange={handleFieldChange} />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <FieldDisplay label="Email" value={caseData.debtor_email} />
                <FieldDisplay label="Phone" value={caseData.debtor_phone} />
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>

        {/* Address Section */}
        <Collapsible open={sectionsOpen.address}>
          <SectionHeader 
            icon={MapPin} 
            title="Address & Location" 
            open={sectionsOpen.address} 
            onToggle={() => toggleSection('address')}
            filledCount={countFilled(caseData.debtor_address_line1, caseData.debtor_city, caseData.debtor_po_boxes, caseData.service_of_process_address, caseData.original_contract_address)}
            totalCount={8}
            canAdd={isAdmin}
            isEditing={editing}
            onAddClick={startEditing}
          />
          <CollapsibleContent className="pt-3">
            {editing ? (
              <div className="grid grid-cols-2 gap-3">
                <EditableField label="Address Line 1" value={formData.debtor_address_line1} fieldKey="debtor_address_line1" onChange={handleFieldChange} />
                <EditableField label="Address Line 2" value={formData.debtor_address_line2} fieldKey="debtor_address_line2" onChange={handleFieldChange} />
                <EditableField label="City" value={formData.debtor_city} fieldKey="debtor_city" onChange={handleFieldChange} />
                <EditableField 
                  label="State" 
                  value={formData.debtor_state} 
                  fieldKey="debtor_state" 
                  onChange={handleFieldChange} 
                  type="select"
                  options={US_STATES.map(s => ({ value: s, label: s }))}
                />
                <EditableField label="ZIP Code" value={formData.debtor_zip_code} fieldKey="debtor_zip_code" onChange={handleFieldChange} />
                <EditableField label="County" value={formData.debtor_county} fieldKey="debtor_county" onChange={handleFieldChange} />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <FieldDisplay label="Address Line 1" value={caseData.debtor_address_line1} />
                  <FieldDisplay label="Address Line 2" value={caseData.debtor_address_line2} />
                  <FieldDisplay label="City" value={caseData.debtor_city} />
                  <FieldDisplay label="State" value={caseData.debtor_state} />
                  <FieldDisplay label="ZIP" value={caseData.debtor_zip_code} />
                  <FieldDisplay label="County" value={caseData.debtor_county} />
                  <FieldDisplay label="P.O. Boxes" value={caseData.debtor_po_boxes} />
                  <FieldDisplay label="Cities They Travel/Work" value={caseData.cities_debtor_travels_works} />
                  <FieldDisplay label="Known Landlord" value={caseData.known_landlord_names} />
                  <FieldDisplay label="Service of Process Address" value={caseData.service_of_process_address || caseData.successfully_served_address} />
                  <FieldDisplay label="Original Contract Address" value={caseData.original_contract_address} className="col-span-2" />
                </div>
                {previousAddresses.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs uppercase text-muted-foreground mb-2">Previous Addresses</p>
                    <div className="space-y-2">
                      {previousAddresses.map((addr: any, idx: number) => (
                        <div key={idx} className="text-sm p-2 bg-muted/30 rounded">
                          <p className="font-medium">{addr.address}, {addr.city}, {addr.state} {addr.zip}</p>
                          {addr.dates && <p className="text-xs text-muted-foreground">{addr.dates}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </CollapsibleContent>
        </Collapsible>

        {/* Employment Section */}
        <Collapsible open={sectionsOpen.employment}>
          <SectionHeader 
            icon={Briefcase} 
            title="Employment" 
            open={sectionsOpen.employment} 
            onToggle={() => toggleSection('employment')}
            filledCount={countFilled(caseData.employer_name, caseData.employer_address, caseData.employer_phone, caseData.debtor_industry, caseData.debtor_certifications)}
            totalCount={10}
            canAdd={isAdmin}
            isEditing={editing}
            onAddClick={startEditing}
          />
          <CollapsibleContent className="pt-3">
            {editing ? (
              <div className="grid grid-cols-2 gap-3">
                <EditableField label="Employer Name" value={formData.employer_name} fieldKey="employer_name" onChange={handleFieldChange} />
                <EditableField label="Employer Address" value={formData.employer_address} fieldKey="employer_address" onChange={handleFieldChange} />
                <EditableField label="Employer Phone" value={formData.employer_phone} fieldKey="employer_phone" onChange={handleFieldChange} />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 text-sm">
                <FieldDisplay label="Employer Name" value={caseData.employer_name} />
                <FieldDisplay label="Employer Address" value={caseData.employer_address} />
                <FieldDisplay label="Employer Phone" value={caseData.employer_phone} />
                <FieldDisplay label="Employment Dates" value={caseData.employment_dates_approximate} />
                <FieldDisplay label="Industry" value={caseData.debtor_industry?.replace(/_/g, ' ')} className="capitalize" />
                <FieldDisplay label="Certifications" value={caseData.debtor_certifications} />
                <FieldDisplay label="Work Schedule" value={caseData.debtor_work_schedule} />
                <FieldDisplay label="Work Locations" value={caseData.debtor_work_locations} />
                <FieldDisplay label="Coworker Names" value={caseData.debtor_coworker_names} />
                <FieldDisplay label="Is Gig Worker" value={caseData.is_gig_worker} />
                <FieldDisplay label="Last Known Employer" value={caseData.last_known_employer} />
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>

        {/* Business Section */}
        <Collapsible open={sectionsOpen.business}>
          <SectionHeader 
            icon={Building} 
            title="Business/Corporate" 
            open={sectionsOpen.business} 
            onToggle={() => toggleSection('business')}
            filledCount={countFilled(caseData.debtor_owns_business, caseData.debtor_business_name, caseData.debtor_business_ein, caseData.debtor_business_website)}
            totalCount={12}
            canAdd={isAdmin}
            isEditing={editing}
            onAddClick={startEditing}
          />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <FieldDisplay label="Owns Business" value={caseData.debtor_owns_business} />
              <FieldDisplay label="Business Name" value={caseData.debtor_business_name} />
              <FieldDisplay label="Business Type" value={caseData.debtor_business_type?.replace(/_/g, ' ')} className="capitalize" />
              <FieldDisplay label="Business EIN" value={caseData.debtor_business_ein} />
              <FieldDisplay label="Business Phone" value={caseData.debtor_business_phone} />
              <FieldDisplay label="Business Website" value={caseData.debtor_business_website} />
              <FieldDisplay label="Business Address" value={[caseData.debtor_business_address, caseData.debtor_business_city, caseData.debtor_business_state, caseData.debtor_business_zip].filter(Boolean).join(", ")} className="col-span-2" />
              <FieldDisplay label="Registered Agent" value={caseData.debtor_registered_agent_name} />
              <FieldDisplay label="Agent Address" value={caseData.debtor_registered_agent_address} />
            </div>
            {businessOfficers.length > 0 && (
              <div className="mt-3">
                <p className="text-xs uppercase text-muted-foreground mb-2">Business Officers</p>
                <div className="flex flex-wrap gap-2">
                  {businessOfficers.map((officer: any, idx: number) => (
                    <Badge key={idx} variant="secondary">{officer.name} - {officer.title}</Badge>
                  ))}
                </div>
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>

        {/* Vehicles Section */}
        <Collapsible open={sectionsOpen.vehicles}>
          <SectionHeader 
            icon={Car} 
            title="Vehicles" 
            open={sectionsOpen.vehicles} 
            onToggle={() => toggleSection('vehicles')}
            filledCount={countFilled(caseData.vehicle_description, caseData.vehicle_license_plate, caseData.vehicle_color, caseData.recreational_vehicles, caseData.commercial_vehicles)}
            totalCount={6}
            canAdd={isAdmin}
            isEditing={editing}
            onAddClick={startEditing}
          />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <FieldDisplay label="Vehicle Description" value={caseData.vehicle_description} />
              <FieldDisplay label="License Plate" value={caseData.vehicle_license_plate} />
              <FieldDisplay label="Vehicle Color" value={caseData.vehicle_color} />
              <FieldDisplay label="Drives for Work" value={caseData.drives_for_work} />
              <FieldDisplay label="Recreational Vehicles" value={caseData.recreational_vehicles} className="col-span-2" />
              <FieldDisplay label="Commercial Vehicles" value={caseData.commercial_vehicles} className="col-span-2" />
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Financial Section */}
        <Collapsible open={sectionsOpen.financial}>
          <SectionHeader 
            icon={DollarSign} 
            title="Financial/Banking" 
            open={sectionsOpen.financial} 
            onToggle={() => toggleSection('financial')}
            filledCount={countFilled(caseData.known_bank_name, caseData.direct_deposit_bank, caseData.payment_app_usernames, caseData.bounced_check_bank)}
            totalCount={5}
            canAdd={isAdmin}
            isEditing={editing}
            onAddClick={startEditing}
          />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <FieldDisplay label="Known Bank" value={caseData.known_bank_name} />
              <FieldDisplay label="Direct Deposit Bank" value={caseData.direct_deposit_bank} />
              <FieldDisplay label="Payment App Usernames" value={caseData.payment_app_usernames} />
              <FieldDisplay label="Bounced Check Bank" value={caseData.bounced_check_bank} />
              <FieldDisplay label="Receives Gov Benefits" value={caseData.receives_government_benefits} />
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Social Media Section */}
        <Collapsible open={sectionsOpen.social}>
          <SectionHeader 
            icon={Share2} 
            title="Social Media" 
            open={sectionsOpen.social} 
            onToggle={() => toggleSection('social')}
            filledCount={countFilled(caseData.debtor_facebook_url, caseData.debtor_linkedin_url, caseData.debtor_instagram_handle, caseData.debtor_other_social)}
            totalCount={4}
            canAdd={isAdmin}
            isEditing={editing}
            onAddClick={startEditing}
          />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <FieldDisplay label="Facebook" value={caseData.debtor_facebook_url} />
              <FieldDisplay label="LinkedIn" value={caseData.debtor_linkedin_url} />
              <FieldDisplay label="Instagram" value={caseData.debtor_instagram_handle} />
              <FieldDisplay label="Other Social" value={caseData.debtor_other_social} />
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Relationships Section */}
        <Collapsible open={sectionsOpen.relationships}>
          <SectionHeader 
            icon={Heart} 
            title="Relationships" 
            open={sectionsOpen.relationships} 
            onToggle={() => toggleSection('relationships')}
            filledCount={countFilled(caseData.debtor_spouse_name, caseData.debtor_ex_spouse_name, caseData.debtor_marital_status, knownAssociates.relatives, knownAssociates.roommates)}
            totalCount={8}
            canAdd={isAdmin}
            isEditing={editing}
            onAddClick={startEditing}
          />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <FieldDisplay label="Marital Status" value={caseData.debtor_marital_status} className="capitalize" />
              <FieldDisplay label="Spouse Name" value={caseData.debtor_spouse_name} />
              <FieldDisplay label="Ex-Spouse Name" value={caseData.debtor_ex_spouse_name} />
              <FieldDisplay label="Parents" value={caseData.debtor_parents_names} />
              <FieldDisplay label="Adult Children" value={caseData.debtor_adult_children} />
              <FieldDisplay label="Roommates" value={caseData.debtor_roommates || knownAssociates.roommates} />
              <FieldDisplay label="Loan Cosigners" value={caseData.loan_cosigners} />
              <FieldDisplay label="Property Coowners" value={caseData.property_coowners} />
              <FieldDisplay label="Known Relatives" value={knownAssociates.relatives} />
              <FieldDisplay label="Known Associates" value={caseData.debtor_known_associates || knownAssociates.business_partners} />
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Behavioral Section */}
        <Collapsible open={sectionsOpen.behavioral}>
          <SectionHeader 
            icon={Activity} 
            title="Behavioral/Habits" 
            open={sectionsOpen.behavioral} 
            onToggle={() => toggleSection('behavioral')}
            filledCount={countFilled(caseData.known_hobbies, caseData.favorite_locations, caseData.organizations_churches, caseData.gym_memberships)}
            totalCount={7}
            canAdd={isAdmin}
            isEditing={editing}
            onAddClick={startEditing}
          />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <FieldDisplay label="Known Hobbies" value={caseData.known_hobbies} />
              <FieldDisplay label="Favorite Locations" value={caseData.favorite_locations} />
              <FieldDisplay label="Organizations/Churches" value={caseData.organizations_churches} />
              <FieldDisplay label="Children's Schools" value={caseData.children_schools} />
              <FieldDisplay label="Travel Patterns" value={caseData.known_travel_patterns} />
              <FieldDisplay label="Gym Memberships" value={caseData.gym_memberships} />
              <FieldDisplay label="Uniform Description" value={caseData.uniform_description} />
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Legal History Section */}
        <Collapsible open={sectionsOpen.legal}>
          <SectionHeader 
            icon={Scale} 
            title="Legal History" 
            open={sectionsOpen.legal} 
            onToggle={() => toggleSection('legal')}
            filledCount={countFilled(caseData.has_bankruptcy_filing, caseData.bankruptcy_chapter, caseData.bankruptcy_case_number, caseData.successfully_served_address)}
            totalCount={8}
            canAdd={isAdmin}
            isEditing={editing}
            onAddClick={startEditing}
          />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <FieldDisplay label="Has Bankruptcy Filing" value={caseData.has_bankruptcy_filing} />
              <FieldDisplay label="Bankruptcy Chapter" value={caseData.bankruptcy_chapter?.replace(/_/g, ' ')} />
              <FieldDisplay label="Bankruptcy Case #" value={caseData.bankruptcy_case_number} />
              <FieldDisplay label="Employed at Judgment" value={caseData.employed_at_judgment_time} />
              <FieldDisplay label="Appeared in Court" value={caseData.debtor_appeared_in_court} />
              <FieldDisplay label="Used Different Names" value={caseData.used_different_names_contracts} />
              <FieldDisplay label="Moved Out of Country" value={caseData.debtor_moved_out_of_country} />
              <FieldDisplay label="Major Life Events" value={caseData.known_major_life_events} />
              <FieldDisplay label="Is Military" value={caseData.is_military_service_member} />
              {caseData.is_military_service_member && (
                <>
                  <FieldDisplay label="Military Branch" value={caseData.military_branch} />
                  <FieldDisplay label="Military ID" value={caseData.military_id_number} />
                </>
              )}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}
