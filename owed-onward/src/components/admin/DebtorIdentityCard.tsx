import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { User, Edit2, Save, X, Plus, Trash2, ChevronDown, Home, Briefcase, Car, Building, AlertTriangle, MapPin, Shield, Heart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { SSNInput, SSNDisplay } from "@/components/ui/ssn-input";

interface DebtorIdentityCardProps {
  caseData: any;
  onUpdate: () => void;
}

const US_STATES = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA",
  "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD",
  "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ",
  "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC",
  "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY"
];

function parseNameParts(fullName: string): { first: string; middle: string; last: string } {
  if (!fullName) return { first: "", middle: "", last: "" };
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return { first: parts[0], middle: "", last: "" };
  if (parts.length === 2) return { first: parts[0], middle: "", last: parts[1] };
  return { first: parts[0], middle: parts.slice(1, -1).join(" "), last: parts[parts.length - 1] };
}

// Display component for a single field
function FieldDisplay({ label, value, className = "" }: { label: string; value: any; className?: string }) {
  const displayValue = value === true ? "Yes" : value === false ? "No" : value;
  return (
    <div className={className}>
      <p className="text-muted-foreground text-xs uppercase">{label}</p>
      <p className="font-medium">
        {displayValue || <span className="text-muted-foreground italic">-</span>}
      </p>
    </div>
  );
}

// Section header component
function SectionHeader({ icon: Icon, title, open, onToggle }: { icon: any; title: string; open: boolean; onToggle: () => void }) {
  return (
    <CollapsibleTrigger 
      onClick={onToggle}
      className="flex items-center gap-2 w-full py-2 px-3 bg-muted/50 rounded-md hover:bg-muted transition-colors"
    >
      <Icon className="h-4 w-4 text-primary" />
      <span className="font-medium text-sm">{title}</span>
      <ChevronDown className={`h-4 w-4 ml-auto transition-transform ${open ? 'rotate-180' : ''}`} />
    </CollapsibleTrigger>
  );
}

export function DebtorIdentityCard({ caseData, onUpdate }: DebtorIdentityCardProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newAlias, setNewAlias] = useState("");
  
  // Section open states
  const [sectionsOpen, setSectionsOpen] = useState({
    identity: true,
    contact: false,
    family: false,
    address: false,
    living: false,
    employment: false,
    assets: false,
    business: false,
    bankruptcy: false,
  });

  const toggleSection = (section: keyof typeof sectionsOpen) => {
    setSectionsOpen(prev => ({ ...prev, [section]: !prev[section] }));
  };

  // Get debtor profile data
  const profile = caseData.debtor_profile || {};
  
  // Parse name from separate fields or fall back to parsing full name
  const initialName = caseData.debtor_first_name 
    ? { first: caseData.debtor_first_name || "", middle: caseData.debtor_middle_name || "", last: caseData.debtor_last_name || "" }
    : parseNameParts(caseData.debtor_name || "");

  // Form data for case fields
  const [formData, setFormData] = useState({
    // Personal identifiers
    debtor_first_name: initialName.first,
    debtor_middle_name: initialName.middle,
    debtor_last_name: initialName.last,
    debtor_aliases: caseData.debtor_aliases || [],
    debtor_dob: caseData.debtor_dob || "",
    debtor_ssn_full: caseData.debtor_ssn_full || "",
    debtor_dl_number: caseData.debtor_dl_number || "",
    debtor_dl_state: caseData.debtor_dl_state || "",
    // Contact
    debtor_email: caseData.debtor_email || "",
    debtor_phone: caseData.debtor_phone || "",
    // Family
    debtor_marital_status: caseData.debtor_marital_status || "",
    debtor_spouse_name: caseData.debtor_spouse_name || "",
    debtor_known_associates: caseData.debtor_known_associates || "",
    // Military
    is_military_service_member: caseData.is_military_service_member || false,
    military_branch: caseData.military_branch || "",
    military_id_number: caseData.military_id_number || "",
    // Address
    debtor_address_line1: caseData.debtor_address_line1 || "",
    debtor_address_line2: caseData.debtor_address_line2 || "",
    debtor_city: caseData.debtor_city || "",
    debtor_state: caseData.debtor_state || "",
    debtor_zip_code: caseData.debtor_zip_code || "",
    debtor_county: caseData.debtor_county || "",
  });

  // Form data for profile fields
  const [profileData, setProfileData] = useState({
    // Living situation
    owns_home: profile.owns_home || false,
    home_value_estimate: profile.home_value_estimate || "",
    home_address: profile.home_address || "",
    rents_home: profile.rents_home || false,
    rents_apartment: profile.rents_apartment || false,
    apartment_address: profile.apartment_address || "",
    lives_out_of_state: profile.lives_out_of_state || false,
    out_of_state_location: profile.out_of_state_location || "",
    // Employment
    is_employed: profile.is_employed || false,
    employer_name: profile.employer_name || "",
    employer_occupation: profile.employer_occupation || "",
    is_self_employed: profile.is_self_employed || false,
    self_employed_occupation: profile.self_employed_occupation || "",
    is_unemployed: profile.is_unemployed || false,
    last_known_employer: profile.last_known_employer || "",
    // Assets
    owns_car: profile.owns_car || false,
    car_year: profile.car_year || "",
    car_make: profile.car_make || "",
    car_model: profile.car_model || "",
    owns_additional_cars: profile.owns_additional_cars || false,
    additional_cars_description: profile.additional_cars_description || "",
    owns_boat: profile.owns_boat || false,
    boat_description: profile.boat_description || "",
    owns_real_estate: profile.owns_real_estate || false,
    real_estate_description: profile.real_estate_description || "",
    owns_rental_property: profile.owns_rental_property || false,
    rental_address: profile.rental_address || "",
    rental_property_description: profile.rental_property_description || "",
    // Business
    is_business_partner: profile.is_business_partner || false,
    business_partner_description: profile.business_partner_description || "",
    doing_business_as: profile.doing_business_as || "",
    is_incorporated: profile.is_incorporated || false,
    has_written_check: profile.has_written_check || false,
    has_judgments_against_others: profile.has_judgments_against_others || false,
    is_fugitive: profile.is_fugitive || false,
    // Bankruptcy
    has_filed_bankruptcy: profile.has_filed_bankruptcy || false,
    intends_to_file_bankruptcy: profile.intends_to_file_bankruptcy || false,
    prior_liens_description: profile.prior_liens_description || "",
    prior_garnishments_description: profile.prior_garnishments_description || "",
    additional_notes: profile.additional_notes || "",
  });

  const getFullName = () => {
    return [formData.debtor_first_name, formData.debtor_middle_name, formData.debtor_last_name]
      .filter(Boolean)
      .join(" ");
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const fullName = getFullName();
      
      // Update case fields
      const { error: caseError } = await supabase
        .from("cases")
        .update({
          debtor_first_name: formData.debtor_first_name || null,
          debtor_middle_name: formData.debtor_middle_name || null,
          debtor_last_name: formData.debtor_last_name || null,
          debtor_name: fullName,
          debtor_aliases: formData.debtor_aliases,
          debtor_dob: formData.debtor_dob || null,
          debtor_ssn_full: formData.debtor_ssn_full || null,
          debtor_ssn_last4: formData.debtor_ssn_full ? formData.debtor_ssn_full.replace(/\D/g, '').slice(-4) : null,
          debtor_dl_number: formData.debtor_dl_number || null,
          debtor_dl_state: formData.debtor_dl_state || null,
          debtor_marital_status: formData.debtor_marital_status || null,
          debtor_spouse_name: formData.debtor_spouse_name || null,
          debtor_known_associates: formData.debtor_known_associates || null,
          debtor_email: formData.debtor_email || null,
          debtor_phone: formData.debtor_phone || null,
          is_military_service_member: formData.is_military_service_member,
          military_branch: formData.military_branch || null,
          military_id_number: formData.military_id_number || null,
          debtor_address_line1: formData.debtor_address_line1 || null,
          debtor_address_line2: formData.debtor_address_line2 || null,
          debtor_city: formData.debtor_city || null,
          debtor_state: formData.debtor_state || null,
          debtor_zip_code: formData.debtor_zip_code || null,
          debtor_county: formData.debtor_county || null,
        })
        .eq("id", caseData.id);

      if (caseError) throw caseError;

      // Update or insert profile fields if there's a profile
      if (profile.id) {
        const { error: profileError } = await supabase
          .from("debtor_profiles")
          .update({
            owns_home: profileData.owns_home,
            home_value_estimate: profileData.home_value_estimate ? Number(profileData.home_value_estimate) : null,
            home_address: profileData.home_address || null,
            rents_home: profileData.rents_home,
            rents_apartment: profileData.rents_apartment,
            apartment_address: profileData.apartment_address || null,
            lives_out_of_state: profileData.lives_out_of_state,
            out_of_state_location: profileData.out_of_state_location || null,
            is_employed: profileData.is_employed,
            employer_name: profileData.employer_name || null,
            employer_occupation: profileData.employer_occupation || null,
            is_self_employed: profileData.is_self_employed,
            self_employed_occupation: profileData.self_employed_occupation || null,
            is_unemployed: profileData.is_unemployed,
            last_known_employer: profileData.last_known_employer || null,
            owns_car: profileData.owns_car,
            car_year: profileData.car_year || null,
            car_make: profileData.car_make || null,
            car_model: profileData.car_model || null,
            owns_additional_cars: profileData.owns_additional_cars,
            additional_cars_description: profileData.additional_cars_description || null,
            owns_boat: profileData.owns_boat,
            boat_description: profileData.boat_description || null,
            owns_real_estate: profileData.owns_real_estate,
            real_estate_description: profileData.real_estate_description || null,
            owns_rental_property: profileData.owns_rental_property,
            rental_address: profileData.rental_address || null,
            rental_property_description: profileData.rental_property_description || null,
            is_business_partner: profileData.is_business_partner,
            business_partner_description: profileData.business_partner_description || null,
            doing_business_as: profileData.doing_business_as || null,
            is_incorporated: profileData.is_incorporated,
            has_written_check: profileData.has_written_check,
            has_judgments_against_others: profileData.has_judgments_against_others,
            is_fugitive: profileData.is_fugitive,
            has_filed_bankruptcy: profileData.has_filed_bankruptcy,
            intends_to_file_bankruptcy: profileData.intends_to_file_bankruptcy,
            prior_liens_description: profileData.prior_liens_description || null,
            prior_garnishments_description: profileData.prior_garnishments_description || null,
            additional_notes: profileData.additional_notes || null,
          })
          .eq("id", profile.id);

        if (profileError) throw profileError;
      } else {
        // Create new profile if none exists
        const { error: insertError } = await supabase
          .from("debtor_profiles")
          .insert({
            case_id: caseData.id,
            owns_home: profileData.owns_home,
            home_value_estimate: profileData.home_value_estimate ? Number(profileData.home_value_estimate) : null,
            home_address: profileData.home_address || null,
            rents_home: profileData.rents_home,
            rents_apartment: profileData.rents_apartment,
            apartment_address: profileData.apartment_address || null,
            lives_out_of_state: profileData.lives_out_of_state,
            out_of_state_location: profileData.out_of_state_location || null,
            is_employed: profileData.is_employed,
            employer_name: profileData.employer_name || null,
            employer_occupation: profileData.employer_occupation || null,
            is_self_employed: profileData.is_self_employed,
            self_employed_occupation: profileData.self_employed_occupation || null,
            is_unemployed: profileData.is_unemployed,
            last_known_employer: profileData.last_known_employer || null,
            owns_car: profileData.owns_car,
            car_year: profileData.car_year || null,
            car_make: profileData.car_make || null,
            car_model: profileData.car_model || null,
            owns_additional_cars: profileData.owns_additional_cars,
            additional_cars_description: profileData.additional_cars_description || null,
            owns_boat: profileData.owns_boat,
            boat_description: profileData.boat_description || null,
            owns_real_estate: profileData.owns_real_estate,
            real_estate_description: profileData.real_estate_description || null,
            owns_rental_property: profileData.owns_rental_property,
            rental_address: profileData.rental_address || null,
            rental_property_description: profileData.rental_property_description || null,
            is_business_partner: profileData.is_business_partner,
            business_partner_description: profileData.business_partner_description || null,
            doing_business_as: profileData.doing_business_as || null,
            is_incorporated: profileData.is_incorporated,
            has_written_check: profileData.has_written_check,
            has_judgments_against_others: profileData.has_judgments_against_others,
            is_fugitive: profileData.is_fugitive,
            has_filed_bankruptcy: profileData.has_filed_bankruptcy,
            intends_to_file_bankruptcy: profileData.intends_to_file_bankruptcy,
            prior_liens_description: profileData.prior_liens_description || null,
            prior_garnishments_description: profileData.prior_garnishments_description || null,
            additional_notes: profileData.additional_notes || null,
          });

        if (insertError) throw insertError;
      }

      toast.success("Debtor information updated");
      setEditing(false);
      onUpdate();
    } catch (error: any) {
      toast.error(error.message || "Failed to update");
    } finally {
      setSaving(false);
    }
  };

  const addAlias = () => {
    if (newAlias.trim() && !formData.debtor_aliases.includes(newAlias.trim())) {
      setFormData({
        ...formData,
        debtor_aliases: [...formData.debtor_aliases, newAlias.trim()]
      });
      setNewAlias("");
    }
  };

  const removeAlias = (alias: string) => {
    setFormData({
      ...formData,
      debtor_aliases: formData.debtor_aliases.filter((a: string) => a !== alias)
    });
  };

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

  if (editing) {
    return (
      <Card className="border-l-4 border-l-green-500">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <User className="h-5 w-5" />
              Edit Debtor Identity - Current Intel
            </CardTitle>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setEditing(false)} disabled={saving}>
                <X className="h-4 w-4 mr-1" /> Cancel
              </Button>
              <Button size="sm" onClick={handleSave} disabled={saving}>
                <Save className="h-4 w-4 mr-1" /> {saving ? "Saving..." : "Save All"}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6 max-h-[70vh] overflow-y-auto">
          {/* Personal Identifiers */}
          <div className="space-y-4 p-4 border rounded-lg">
            <h4 className="font-medium flex items-center gap-2"><User className="h-4 w-4" /> Personal Identifiers</h4>
            <div className="grid grid-cols-3 gap-2">
              <Input placeholder="First Name" value={formData.debtor_first_name} onChange={(e) => setFormData({ ...formData, debtor_first_name: e.target.value })} />
              <Input placeholder="Middle Name" value={formData.debtor_middle_name} onChange={(e) => setFormData({ ...formData, debtor_middle_name: e.target.value })} />
              <Input placeholder="Last Name" value={formData.debtor_last_name} onChange={(e) => setFormData({ ...formData, debtor_last_name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Aliases / AKAs</Label>
              <div className="flex flex-wrap gap-2 mb-2">
                {formData.debtor_aliases.map((alias: string) => (
                  <Badge key={alias} variant="secondary" className="gap-1">
                    {alias}
                    <button onClick={() => removeAlias(alias)} className="hover:text-destructive"><Trash2 className="h-3 w-3" /></button>
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Input placeholder="Add alias..." value={newAlias} onChange={(e) => setNewAlias(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addAlias())} />
                <Button type="button" variant="outline" size="sm" onClick={addAlias}><Plus className="h-4 w-4" /></Button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Date of Birth</Label>
                <Input type="date" value={formData.debtor_dob} onChange={(e) => setFormData({ ...formData, debtor_dob: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Social Security Number</Label>
                <SSNInput 
                  value={formData.debtor_ssn_full} 
                  onChange={(value) => setFormData({ ...formData, debtor_ssn_full: value })} 
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Driver License #</Label>
                <Input value={formData.debtor_dl_number} onChange={(e) => setFormData({ ...formData, debtor_dl_number: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>DL State</Label>
                <Select value={formData.debtor_dl_state} onValueChange={(v) => setFormData({ ...formData, debtor_dl_state: v })}>
                  <SelectTrigger><SelectValue placeholder="Select state" /></SelectTrigger>
                  <SelectContent>{US_STATES.map((st) => (<SelectItem key={st} value={st}>{st}</SelectItem>))}</SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Contact Info */}
          <div className="space-y-4 p-4 border rounded-lg">
            <h4 className="font-medium flex items-center gap-2"><User className="h-4 w-4" /> Contact Information</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Email</Label>
                <Input type="email" value={formData.debtor_email} onChange={(e) => setFormData({ ...formData, debtor_email: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input value={formData.debtor_phone} onChange={(e) => setFormData({ ...formData, debtor_phone: e.target.value })} />
              </div>
            </div>
          </div>

          {/* Family Info */}
          <div className="space-y-4 p-4 border rounded-lg">
            <h4 className="font-medium flex items-center gap-2"><Heart className="h-4 w-4" /> Family Information</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Marital Status</Label>
                <Select value={formData.debtor_marital_status} onValueChange={(v) => setFormData({ ...formData, debtor_marital_status: v })}>
                  <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="single">Single</SelectItem>
                    <SelectItem value="married">Married</SelectItem>
                    <SelectItem value="divorced">Divorced</SelectItem>
                    <SelectItem value="widowed">Widowed</SelectItem>
                    <SelectItem value="unknown">Unknown</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Spouse Name</Label>
                <Input value={formData.debtor_spouse_name} onChange={(e) => setFormData({ ...formData, debtor_spouse_name: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Known Associates</Label>
              <Textarea value={formData.debtor_known_associates} onChange={(e) => setFormData({ ...formData, debtor_known_associates: e.target.value })} rows={2} />
            </div>
          </div>

          {/* Military Service */}
          <div className="space-y-4 p-4 border rounded-lg">
            <h4 className="font-medium flex items-center gap-2"><Shield className="h-4 w-4" /> Military Service</h4>
            <div className="flex items-center space-x-2">
              <Checkbox id="is_military" checked={formData.is_military_service_member} onCheckedChange={(checked) => setFormData({ ...formData, is_military_service_member: checked === true })} />
              <Label htmlFor="is_military" className="font-normal">Military Service Member</Label>
            </div>
            {formData.is_military_service_member && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Branch</Label>
                  <Input value={formData.military_branch} onChange={(e) => setFormData({ ...formData, military_branch: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Military ID</Label>
                  <Input value={formData.military_id_number} onChange={(e) => setFormData({ ...formData, military_id_number: e.target.value })} />
                </div>
              </div>
            )}
          </div>

          {/* Address */}
          <div className="space-y-4 p-4 border rounded-lg">
            <h4 className="font-medium flex items-center gap-2"><MapPin className="h-4 w-4" /> Current Address</h4>
            <Input placeholder="Address Line 1" value={formData.debtor_address_line1} onChange={(e) => setFormData({ ...formData, debtor_address_line1: e.target.value })} />
            <Input placeholder="Address Line 2" value={formData.debtor_address_line2} onChange={(e) => setFormData({ ...formData, debtor_address_line2: e.target.value })} />
            <div className="grid grid-cols-4 gap-2">
              <Input placeholder="City" value={formData.debtor_city} onChange={(e) => setFormData({ ...formData, debtor_city: e.target.value })} className="col-span-2" />
              <Select value={formData.debtor_state} onValueChange={(v) => setFormData({ ...formData, debtor_state: v })}>
                <SelectTrigger><SelectValue placeholder="State" /></SelectTrigger>
                <SelectContent>{US_STATES.map((st) => (<SelectItem key={st} value={st}>{st}</SelectItem>))}</SelectContent>
              </Select>
              <Input placeholder="ZIP" value={formData.debtor_zip_code} onChange={(e) => setFormData({ ...formData, debtor_zip_code: e.target.value })} />
            </div>
            <Input placeholder="County" value={formData.debtor_county} onChange={(e) => setFormData({ ...formData, debtor_county: e.target.value })} />
          </div>

          {/* Living Situation */}
          <div className="space-y-4 p-4 border rounded-lg">
            <h4 className="font-medium flex items-center gap-2"><Home className="h-4 w-4" /> Living Situation</h4>
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox checked={profileData.owns_home} onCheckedChange={(c) => setProfileData({ ...profileData, owns_home: c === true })} />
                <Label className="font-normal">Owns Home</Label>
              </div>
              {profileData.owns_home && (
                <div className="ml-6 grid grid-cols-2 gap-2">
                  <Input placeholder="Home Value Estimate" type="number" value={profileData.home_value_estimate} onChange={(e) => setProfileData({ ...profileData, home_value_estimate: e.target.value })} />
                  <Input placeholder="Home Address" value={profileData.home_address} onChange={(e) => setProfileData({ ...profileData, home_address: e.target.value })} />
                </div>
              )}
              <div className="flex items-center space-x-2">
                <Checkbox checked={profileData.rents_home} onCheckedChange={(c) => setProfileData({ ...profileData, rents_home: c === true })} />
                <Label className="font-normal">Rents Home</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox checked={profileData.rents_apartment} onCheckedChange={(c) => setProfileData({ ...profileData, rents_apartment: c === true })} />
                <Label className="font-normal">Rents Apartment</Label>
              </div>
              {(profileData.rents_home || profileData.rents_apartment) && (
                <Input className="ml-6" placeholder="Rental Address" value={profileData.apartment_address} onChange={(e) => setProfileData({ ...profileData, apartment_address: e.target.value })} />
              )}
              <div className="flex items-center space-x-2">
                <Checkbox checked={profileData.lives_out_of_state} onCheckedChange={(c) => setProfileData({ ...profileData, lives_out_of_state: c === true })} />
                <Label className="font-normal">Lives Out of State</Label>
              </div>
              {profileData.lives_out_of_state && (
                <Input className="ml-6" placeholder="Location" value={profileData.out_of_state_location} onChange={(e) => setProfileData({ ...profileData, out_of_state_location: e.target.value })} />
              )}
            </div>
          </div>

          {/* Employment */}
          <div className="space-y-4 p-4 border rounded-lg">
            <h4 className="font-medium flex items-center gap-2"><Briefcase className="h-4 w-4" /> Employment Status</h4>
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox checked={profileData.is_employed} onCheckedChange={(c) => setProfileData({ ...profileData, is_employed: c === true })} />
                <Label className="font-normal">Employed</Label>
              </div>
              {profileData.is_employed && (
                <div className="ml-6 grid grid-cols-2 gap-2">
                  <Input placeholder="Employer Name" value={profileData.employer_name} onChange={(e) => setProfileData({ ...profileData, employer_name: e.target.value })} />
                  <Input placeholder="Occupation" value={profileData.employer_occupation} onChange={(e) => setProfileData({ ...profileData, employer_occupation: e.target.value })} />
                </div>
              )}
              <div className="flex items-center space-x-2">
                <Checkbox checked={profileData.is_self_employed} onCheckedChange={(c) => setProfileData({ ...profileData, is_self_employed: c === true })} />
                <Label className="font-normal">Self-Employed</Label>
              </div>
              {profileData.is_self_employed && (
                <Input className="ml-6" placeholder="Self-Employment Details" value={profileData.self_employed_occupation} onChange={(e) => setProfileData({ ...profileData, self_employed_occupation: e.target.value })} />
              )}
              <div className="flex items-center space-x-2">
                <Checkbox checked={profileData.is_unemployed} onCheckedChange={(c) => setProfileData({ ...profileData, is_unemployed: c === true })} />
                <Label className="font-normal">Unemployed</Label>
              </div>
              {profileData.is_unemployed && (
                <Input className="ml-6" placeholder="Last Known Employer" value={profileData.last_known_employer} onChange={(e) => setProfileData({ ...profileData, last_known_employer: e.target.value })} />
              )}
            </div>
          </div>

          {/* Assets */}
          <div className="space-y-4 p-4 border rounded-lg">
            <h4 className="font-medium flex items-center gap-2"><Car className="h-4 w-4" /> Known Assets</h4>
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox checked={profileData.owns_car} onCheckedChange={(c) => setProfileData({ ...profileData, owns_car: c === true })} />
                <Label className="font-normal">Owns Vehicle</Label>
              </div>
              {profileData.owns_car && (
                <div className="ml-6 grid grid-cols-3 gap-2">
                  <Input placeholder="Year" value={profileData.car_year} onChange={(e) => setProfileData({ ...profileData, car_year: e.target.value })} />
                  <Input placeholder="Make" value={profileData.car_make} onChange={(e) => setProfileData({ ...profileData, car_make: e.target.value })} />
                  <Input placeholder="Model" value={profileData.car_model} onChange={(e) => setProfileData({ ...profileData, car_model: e.target.value })} />
                </div>
              )}
              <div className="flex items-center space-x-2">
                <Checkbox checked={profileData.owns_additional_cars} onCheckedChange={(c) => setProfileData({ ...profileData, owns_additional_cars: c === true })} />
                <Label className="font-normal">Additional Vehicles</Label>
              </div>
              {profileData.owns_additional_cars && (
                <Textarea className="ml-6" placeholder="Additional vehicle details" value={profileData.additional_cars_description} onChange={(e) => setProfileData({ ...profileData, additional_cars_description: e.target.value })} rows={2} />
              )}
              <div className="flex items-center space-x-2">
                <Checkbox checked={profileData.owns_boat} onCheckedChange={(c) => setProfileData({ ...profileData, owns_boat: c === true })} />
                <Label className="font-normal">Owns Boat</Label>
              </div>
              {profileData.owns_boat && (
                <Input className="ml-6" placeholder="Boat details" value={profileData.boat_description} onChange={(e) => setProfileData({ ...profileData, boat_description: e.target.value })} />
              )}
              <div className="flex items-center space-x-2">
                <Checkbox checked={profileData.owns_real_estate} onCheckedChange={(c) => setProfileData({ ...profileData, owns_real_estate: c === true })} />
                <Label className="font-normal">Owns Real Estate</Label>
              </div>
              {profileData.owns_real_estate && (
                <Textarea className="ml-6" placeholder="Real estate details" value={profileData.real_estate_description} onChange={(e) => setProfileData({ ...profileData, real_estate_description: e.target.value })} rows={2} />
              )}
              <div className="flex items-center space-x-2">
                <Checkbox checked={profileData.owns_rental_property} onCheckedChange={(c) => setProfileData({ ...profileData, owns_rental_property: c === true })} />
                <Label className="font-normal">Owns Rental Property</Label>
              </div>
              {profileData.owns_rental_property && (
                <div className="ml-6 space-y-2">
                  <Input placeholder="Rental property address" value={profileData.rental_address} onChange={(e) => setProfileData({ ...profileData, rental_address: e.target.value })} />
                  <Textarea placeholder="Rental property details" value={profileData.rental_property_description} onChange={(e) => setProfileData({ ...profileData, rental_property_description: e.target.value })} rows={2} />
                </div>
              )}
            </div>
          </div>

          {/* Business & Legal */}
          <div className="space-y-4 p-4 border rounded-lg">
            <h4 className="font-medium flex items-center gap-2"><Building className="h-4 w-4" /> Business & Legal Status</h4>
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox checked={profileData.is_business_partner} onCheckedChange={(c) => setProfileData({ ...profileData, is_business_partner: c === true })} />
                <Label className="font-normal">Business Partner</Label>
              </div>
              {profileData.is_business_partner && (
                <Textarea className="ml-6" placeholder="Partnership details" value={profileData.business_partner_description} onChange={(e) => setProfileData({ ...profileData, business_partner_description: e.target.value })} rows={2} />
              )}
              <div className="space-y-2">
                <Label>DBA / Trade Name</Label>
                <Input value={profileData.doing_business_as} onChange={(e) => setProfileData({ ...profileData, doing_business_as: e.target.value })} />
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox checked={profileData.is_incorporated} onCheckedChange={(c) => setProfileData({ ...profileData, is_incorporated: c === true })} />
                <Label className="font-normal">Incorporated</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox checked={profileData.has_written_check} onCheckedChange={(c) => setProfileData({ ...profileData, has_written_check: c === true })} />
                <Label className="font-normal">Has Written Bad Checks</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox checked={profileData.has_judgments_against_others} onCheckedChange={(c) => setProfileData({ ...profileData, has_judgments_against_others: c === true })} />
                <Label className="font-normal">Has Judgments Against Others</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox checked={profileData.is_fugitive} onCheckedChange={(c) => setProfileData({ ...profileData, is_fugitive: c === true })} />
                <Label className="font-normal">Is Fugitive</Label>
              </div>
            </div>
          </div>

          {/* Bankruptcy */}
          <div className="space-y-4 p-4 border rounded-lg">
            <h4 className="font-medium flex items-center gap-2"><AlertTriangle className="h-4 w-4" /> Bankruptcy & Enforcement History</h4>
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox checked={profileData.has_filed_bankruptcy} onCheckedChange={(c) => setProfileData({ ...profileData, has_filed_bankruptcy: c === true })} />
                <Label className="font-normal">Has Filed Bankruptcy</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox checked={profileData.intends_to_file_bankruptcy} onCheckedChange={(c) => setProfileData({ ...profileData, intends_to_file_bankruptcy: c === true })} />
                <Label className="font-normal">Intends to File Bankruptcy</Label>
              </div>
              <div className="space-y-2">
                <Label>Prior Liens (if known)</Label>
                <Textarea value={profileData.prior_liens_description} onChange={(e) => setProfileData({ ...profileData, prior_liens_description: e.target.value })} rows={2} />
              </div>
              <div className="space-y-2">
                <Label>Prior Garnishments (if known)</Label>
                <Textarea value={profileData.prior_garnishments_description} onChange={(e) => setProfileData({ ...profileData, prior_garnishments_description: e.target.value })} rows={2} />
              </div>
              <div className="space-y-2">
                <Label>Additional Notes</Label>
                <Textarea value={profileData.additional_notes} onChange={(e) => setProfileData({ ...profileData, additional_notes: e.target.value })} rows={3} />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Display mode
  return (
    <Card className="border-l-4 border-l-green-500">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <User className="h-5 w-5" />
            Debtor Identity - Current Intel
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
            <Edit2 className="h-4 w-4 mr-1" /> Edit
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">Updated information from intelligence & research</p>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Identity Section */}
        <Collapsible open={sectionsOpen.identity}>
          <SectionHeader icon={User} title="Personal Identifiers" open={sectionsOpen.identity} onToggle={() => toggleSection('identity')} />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
              <FieldDisplay label="First Name" value={caseData.debtor_first_name || parseNameParts(caseData.debtor_name).first} />
              <FieldDisplay label="Middle Name" value={caseData.debtor_middle_name || parseNameParts(caseData.debtor_name).middle} />
              <FieldDisplay label="Last Name" value={caseData.debtor_last_name || parseNameParts(caseData.debtor_name).last} />
              <FieldDisplay label="DOB" value={caseData.debtor_dob ? new Date(caseData.debtor_dob).toLocaleDateString() : null} />
              <FieldDisplay label="Approximate Age" value={profile.approximate_age || caseData.debtor_age_or_status} />
              <FieldDisplay label="Gender" value={profile.gender} className="capitalize" />
              <div>
                <p className="text-muted-foreground text-xs uppercase">Social Security Number</p>
                <div className="font-medium">
                  {caseData.debtor_ssn_full ? (
                    <SSNDisplay ssn={caseData.debtor_ssn_full} canReveal={true} />
                  ) : caseData.debtor_ssn_last4 ? (
                    <span className="font-mono">***-**-{caseData.debtor_ssn_last4}</span>
                  ) : (
                    <span className="text-muted-foreground italic">-</span>
                  )}
                </div>
              </div>
              <FieldDisplay label="Driver License" value={caseData.debtor_dl_number ? `${caseData.debtor_dl_number} (${caseData.debtor_dl_state || '?'})` : null} />
              {caseData.debtor_aliases?.length > 0 && (
                <div className="col-span-2 md:col-span-3">
                  <p className="text-muted-foreground text-xs uppercase">Aliases</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {(Array.isArray(caseData.debtor_aliases) ? caseData.debtor_aliases : typeof caseData.debtor_aliases === 'string' && caseData.debtor_aliases ? caseData.debtor_aliases.split(',').map((s:string)=>s.trim()) : []).map((alias: string) => (
                      <Badge key={alias} variant="secondary" className="text-xs">{alias}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Contact Section */}
        <Collapsible open={sectionsOpen.contact}>
          <SectionHeader icon={User} title="Contact Information" open={sectionsOpen.contact} onToggle={() => toggleSection('contact')} />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <FieldDisplay label="Email" value={caseData.debtor_email} />
              <FieldDisplay label="Phone" value={caseData.debtor_phone} />
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Family Section */}
        <Collapsible open={sectionsOpen.family}>
          <SectionHeader icon={Heart} title="Family Information" open={sectionsOpen.family} onToggle={() => toggleSection('family')} />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <FieldDisplay label="Marital Status" value={caseData.debtor_marital_status} className="capitalize" />
              <FieldDisplay label="Spouse Name" value={caseData.debtor_spouse_name || profile.spouse_name} />
              {(profile.is_divorced || caseData.debtor_marital_status === 'divorced') && (
                <>
                  <FieldDisplay label="Divorce When" value={profile.divorce_when} />
                  <FieldDisplay label="Divorce State" value={profile.divorce_state} />
                </>
              )}
              <FieldDisplay label="Known Associates" value={caseData.debtor_known_associates} className="col-span-2" />
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Military Section */}
        {(caseData.is_military_service_member || profile.is_military) && (
          <Collapsible open={true}>
            <SectionHeader icon={Shield} title="Military Service" open={true} onToggle={() => {}} />
            <CollapsibleContent className="pt-3">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <FieldDisplay label="Service Member" value={caseData.is_military_service_member || profile.is_military} />
                <FieldDisplay label="Branch" value={caseData.military_branch} />
                <FieldDisplay label="Military ID" value={caseData.military_id_number} />
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}

        {/* Address Section */}
        <Collapsible open={sectionsOpen.address}>
          <SectionHeader icon={MapPin} title="Last Known Address" open={sectionsOpen.address} onToggle={() => toggleSection('address')} />
          <CollapsibleContent className="pt-3">
            <div className="text-sm">
              {formatAddress() ? (
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    {caseData.debtor_address_line1 && <p className="font-medium">{caseData.debtor_address_line1}</p>}
                    {caseData.debtor_address_line2 && <p className="font-medium">{caseData.debtor_address_line2}</p>}
                    <p className="font-medium">
                      {[caseData.debtor_city, caseData.debtor_state, caseData.debtor_zip_code].filter(Boolean).join(", ")}
                    </p>
                  </div>
                  <FieldDisplay label="Debtor County" value={caseData.debtor_county} />
                </div>
              ) : (
                <p className="text-muted-foreground italic">No address on file</p>
              )}
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Living Situation Section */}
        <Collapsible open={sectionsOpen.living}>
          <SectionHeader icon={Home} title="Living Situation" open={sectionsOpen.living} onToggle={() => toggleSection('living')} />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <FieldDisplay label="Owns Home" value={profile.owns_home} />
              {profile.owns_home && <FieldDisplay label="Home Value Est." value={profile.home_value_estimate ? `$${profile.home_value_estimate.toLocaleString()}` : null} />}
              {profile.owns_home && <FieldDisplay label="Home Address" value={profile.home_address} className="col-span-2" />}
              <FieldDisplay label="Rents Home" value={profile.rents_home} />
              <FieldDisplay label="Rents Apartment" value={profile.rents_apartment} />
              {(profile.rents_home || profile.rents_apartment) && <FieldDisplay label="Rental Address" value={profile.apartment_address} className="col-span-2" />}
              <FieldDisplay label="Lives Out of State" value={profile.lives_out_of_state} />
              {profile.lives_out_of_state && <FieldDisplay label="Location" value={profile.out_of_state_location} />}
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Employment Section */}
        <Collapsible open={sectionsOpen.employment}>
          <SectionHeader icon={Briefcase} title="Employment Status" open={sectionsOpen.employment} onToggle={() => toggleSection('employment')} />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <FieldDisplay label="Employed" value={profile.is_employed} />
              {profile.is_employed && (
                <>
                  <FieldDisplay label="Employer" value={profile.employer_name} />
                  <FieldDisplay label="Occupation" value={profile.employer_occupation} />
                </>
              )}
              <FieldDisplay label="Self-Employed" value={profile.is_self_employed} />
              {profile.is_self_employed && <FieldDisplay label="Self-Employment Details" value={profile.self_employed_occupation} />}
              <FieldDisplay label="Unemployed" value={profile.is_unemployed} />
              {profile.is_unemployed && <FieldDisplay label="Last Known Employer" value={profile.last_known_employer} />}
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Assets Section */}
        <Collapsible open={sectionsOpen.assets}>
          <SectionHeader icon={Car} title="Known Assets" open={sectionsOpen.assets} onToggle={() => toggleSection('assets')} />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <FieldDisplay label="Owns Vehicle" value={profile.owns_car} />
              {profile.owns_car && (
                <FieldDisplay label="Vehicle" value={[profile.car_year, profile.car_make, profile.car_model].filter(Boolean).join(" ") || null} />
              )}
              <FieldDisplay label="Additional Vehicles" value={profile.owns_additional_cars} />
              {profile.owns_additional_cars && <FieldDisplay label="Details" value={profile.additional_cars_description} className="col-span-2" />}
              <FieldDisplay label="Owns Boat" value={profile.owns_boat} />
              {profile.owns_boat && <FieldDisplay label="Boat Details" value={profile.boat_description} />}
              <FieldDisplay label="Owns Real Estate" value={profile.owns_real_estate} />
              {profile.owns_real_estate && <FieldDisplay label="Real Estate Details" value={profile.real_estate_description} className="col-span-2" />}
              <FieldDisplay label="Owns Rental Property" value={profile.owns_rental_property} />
              {profile.owns_rental_property && (
                <>
                  <FieldDisplay label="Rental Address" value={profile.rental_address} />
                  <FieldDisplay label="Rental Details" value={profile.rental_property_description} className="col-span-2" />
                </>
              )}
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Business & Legal Section */}
        <Collapsible open={sectionsOpen.business}>
          <SectionHeader icon={Building} title="Business & Legal Status" open={sectionsOpen.business} onToggle={() => toggleSection('business')} />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <FieldDisplay label="Business Partner" value={profile.is_business_partner} />
              {profile.is_business_partner && <FieldDisplay label="Partnership Details" value={profile.business_partner_description} className="col-span-2" />}
              <FieldDisplay label="DBA / Trade Name" value={profile.doing_business_as} />
              <FieldDisplay label="Incorporated" value={profile.is_incorporated} />
              <FieldDisplay label="Has Written Bad Checks" value={profile.has_written_check} />
              <FieldDisplay label="Has Judgments Against Others" value={profile.has_judgments_against_others} />
              <FieldDisplay label="Is Fugitive" value={profile.is_fugitive} />
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Bankruptcy Section */}
        <Collapsible open={sectionsOpen.bankruptcy}>
          <SectionHeader icon={AlertTriangle} title="Bankruptcy & Enforcement History" open={sectionsOpen.bankruptcy} onToggle={() => toggleSection('bankruptcy')} />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <FieldDisplay label="Has Filed Bankruptcy" value={profile.has_filed_bankruptcy || caseData.has_bankruptcy_filing} />
              {(profile.has_filed_bankruptcy || caseData.has_bankruptcy_filing) && (
                <>
                  <FieldDisplay label="Bankruptcy Chapter" value={caseData.bankruptcy_chapter} />
                  <FieldDisplay label="Bankruptcy Case #" value={caseData.bankruptcy_case_number} />
                </>
              )}
              <FieldDisplay label="Intends to File Bankruptcy" value={profile.intends_to_file_bankruptcy} />
              <FieldDisplay label="Prior Liens" value={profile.prior_liens_description} className="col-span-2" />
              <FieldDisplay label="Prior Garnishments" value={profile.prior_garnishments_description} className="col-span-2" />
              {profile.additional_notes && <FieldDisplay label="Additional Notes" value={profile.additional_notes} className="col-span-2" />}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}
