import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import { SSNInput } from "@/components/ui/ssn-input";
import { 
  User, MapPin, Briefcase, Building, Car, DollarSign, Share2, Heart, 
  Activity, Scale, FileText, ChevronDown, Plus, Trash2, Camera
} from "lucide-react";

// Data structure for all questionnaire fields
export interface UltimateDebtorData {
  // Section 1: Basic Identity
  debtor_name_suffix: string;
  debtor_maiden_name: string;
  debtor_former_names: string;
  debtor_nicknames: string;
  
  // Section 2: Address & Location History
  debtor_po_boxes: string;
  cities_debtor_travels_works: string;
  known_landlord_names: string;
  service_of_process_address: string;
  original_contract_address: string;
  address_ownership_history: { address: string; owned_or_rented: string; dates: string }[];
  previous_addresses: { address: string; city: string; state: string; zip: string; dates: string }[];
  
  // Section 3: Employment
  employer_name: string;
  employer_address: string;
  employer_phone: string;
  employment_dates_approximate: string;
  debtor_industry: string;
  debtor_certifications: string;
  debtor_work_schedule: string;
  is_gig_worker: boolean;
  debtor_work_locations: string;
  debtor_coworker_names: string;
  is_self_employed: boolean;
  self_employed_details: string;
  last_known_employer: string;
  
  // Section 4: Business/Corporate
  debtor_owns_business: boolean;
  debtor_business_name: string;
  debtor_business_type: string;
  debtor_business_ein: string;
  debtor_business_address: string;
  debtor_business_city: string;
  debtor_business_state: string;
  debtor_business_zip: string;
  debtor_business_phone: string;
  debtor_business_website: string;
  debtor_registered_agent_name: string;
  debtor_registered_agent_address: string;
  debtor_business_officers: { name: string; title: string }[];
  has_business_vehicles: boolean;
  business_vehicles_description: string;
  
  // Section 5: Vehicles
  vehicle_description: string;
  vehicle_license_plate: string;
  vehicle_color: string;
  recreational_vehicles: string;
  commercial_vehicles: string;
  drives_for_work: boolean;
  
  // Section 6: Financial/Banking
  known_bank_name: string;
  direct_deposit_bank: string;
  payment_app_usernames: string;
  bounced_check_bank: string;
  receives_government_benefits: boolean;
  has_safe_deposit_box: string;
  uses_cryptocurrency: string;
  
  // Section 7: Social Media
  debtor_facebook_url: string;
  debtor_linkedin_url: string;
  debtor_instagram_handle: string;
  debtor_other_social: string;
  known_email_addresses: string;
  known_phone_numbers: string;
  
  // Section 8: Relationships
  debtor_spouse_name: string;
  debtor_ex_spouse_name: string;
  debtor_parents_names: string;
  debtor_adult_children: string;
  debtor_roommates: string;
  loan_cosigners: string;
  property_coowners: string;
  known_associates: string;
  
  // Section 9: Behavioral/Habits
  known_hobbies: string;
  favorite_locations: string;
  organizations_churches: string;
  children_schools: string;
  known_travel_patterns: string;
  gym_memberships: string;
  uniform_description: string;
  
  // Section 10: Legal History & Strategic Intel
  bankruptcy_chapter: string;
  bankruptcy_case_number: string;
  employed_at_judgment_time: boolean | null;
  successfully_served_address: string;
  debtor_appeared_in_court: boolean | null;
  used_different_names_contracts: boolean;
  debtor_moved_out_of_country: boolean;
  known_major_life_events: string;
  child_support_obligations: string;
  divorce_details: string;
  prior_enforcement_attempts: string;
  has_paid_before: string;
  threatened_bankruptcy: boolean;
  debtor_hostility_level: string;
  recently_moved: boolean;
  
  // Section 11: Real Property & Income Streams
  known_property_address: string;
  property_owned_or_rented: string;
  rental_income_amount: string;
  tenants_or_manager: string;
  known_income_streams: string;
  accounts_receivable_info: string;
  
  // Section 12: Information Recency
  address_last_verified_date: string;
  employment_last_verified_date: string;
  info_source: string;
  information_age_estimate: string;
}

// Initial empty data
export const initialUltimateDebtorData: UltimateDebtorData = {
  debtor_name_suffix: "",
  debtor_maiden_name: "",
  debtor_former_names: "",
  debtor_nicknames: "",
  debtor_po_boxes: "",
  cities_debtor_travels_works: "",
  known_landlord_names: "",
  service_of_process_address: "",
  original_contract_address: "",
  address_ownership_history: [],
  previous_addresses: [],
  employer_name: "",
  employer_address: "",
  employer_phone: "",
  employment_dates_approximate: "",
  debtor_industry: "",
  debtor_certifications: "",
  debtor_work_schedule: "",
  is_gig_worker: false,
  debtor_work_locations: "",
  debtor_coworker_names: "",
  is_self_employed: false,
  self_employed_details: "",
  last_known_employer: "",
  debtor_owns_business: false,
  debtor_business_name: "",
  debtor_business_type: "",
  debtor_business_ein: "",
  debtor_business_address: "",
  debtor_business_city: "",
  debtor_business_state: "",
  debtor_business_zip: "",
  debtor_business_phone: "",
  debtor_business_website: "",
  debtor_registered_agent_name: "",
  debtor_registered_agent_address: "",
  debtor_business_officers: [],
  has_business_vehicles: false,
  business_vehicles_description: "",
  vehicle_description: "",
  vehicle_license_plate: "",
  vehicle_color: "",
  recreational_vehicles: "",
  commercial_vehicles: "",
  drives_for_work: false,
  known_bank_name: "",
  direct_deposit_bank: "",
  payment_app_usernames: "",
  bounced_check_bank: "",
  receives_government_benefits: false,
  has_safe_deposit_box: "",
  uses_cryptocurrency: "",
  debtor_facebook_url: "",
  debtor_linkedin_url: "",
  debtor_instagram_handle: "",
  debtor_other_social: "",
  known_email_addresses: "",
  known_phone_numbers: "",
  debtor_spouse_name: "",
  debtor_ex_spouse_name: "",
  debtor_parents_names: "",
  debtor_adult_children: "",
  debtor_roommates: "",
  loan_cosigners: "",
  property_coowners: "",
  known_associates: "",
  known_hobbies: "",
  favorite_locations: "",
  organizations_churches: "",
  children_schools: "",
  known_travel_patterns: "",
  gym_memberships: "",
  uniform_description: "",
  bankruptcy_chapter: "",
  bankruptcy_case_number: "",
  employed_at_judgment_time: null,
  successfully_served_address: "",
  debtor_appeared_in_court: null,
  used_different_names_contracts: false,
  debtor_moved_out_of_country: false,
  known_major_life_events: "",
  child_support_obligations: "",
  divorce_details: "",
  prior_enforcement_attempts: "",
  has_paid_before: "",
  threatened_bankruptcy: false,
  debtor_hostility_level: "",
  recently_moved: false,
  known_property_address: "",
  property_owned_or_rented: "",
  rental_income_amount: "",
  tenants_or_manager: "",
  known_income_streams: "",
  accounts_receivable_info: "",
  address_last_verified_date: "",
  employment_last_verified_date: "",
  info_source: "",
  information_age_estimate: "",
};

interface UltimateDebtorQuestionnaireProps {
  data: UltimateDebtorData;
  onChange: (field: string, value: any) => void;
  compact?: boolean;
}

// Section header component
function SectionHeader({ 
  icon: Icon, 
  title, 
  subtitle,
  open, 
  onToggle,
  fieldCount,
  filledCount
}: { 
  icon: any; 
  title: string; 
  subtitle?: string;
  open: boolean; 
  onToggle: () => void;
  fieldCount?: number;
  filledCount?: number;
}) {
  return (
    <CollapsibleTrigger 
      onClick={onToggle}
      className="flex items-center gap-2 w-full py-3 px-4 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
    >
      <Icon className="h-5 w-5 text-primary" />
      <div className="flex-1 text-left">
        <span className="font-semibold">{title}</span>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {fieldCount !== undefined && (
        <Badge variant={filledCount && filledCount > 0 ? "default" : "secondary"} className="text-xs">
          {filledCount || 0}/{fieldCount}
        </Badge>
      )}
      <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
    </CollapsibleTrigger>
  );
}

export function UltimateDebtorQuestionnaire({ data, onChange, compact = false }: UltimateDebtorQuestionnaireProps) {
  const [sectionsOpen, setSectionsOpen] = useState({
    identity: true,
    address: false,
    employment: false,
    business: false,
    vehicles: false,
    financial: false,
    social: false,
    relationships: false,
    behavioral: false,
    legal: false,
    property_income: false,
    recency: true,
  });

  const toggleSection = (section: keyof typeof sectionsOpen) => {
    setSectionsOpen(prev => ({ ...prev, [section]: !prev[section] }));
  };

  // Add previous address
  const addPreviousAddress = () => {
    onChange("previous_addresses", [...data.previous_addresses, { address: "", city: "", state: "", zip: "", dates: "" }]);
  };

  const updatePreviousAddress = (index: number, field: string, value: string) => {
    const updated = [...data.previous_addresses];
    updated[index] = { ...updated[index], [field]: value };
    onChange("previous_addresses", updated);
  };

  const removePreviousAddress = (index: number) => {
    onChange("previous_addresses", data.previous_addresses.filter((_, i) => i !== index));
  };

  // Add business officer
  const addBusinessOfficer = () => {
    onChange("debtor_business_officers", [...data.debtor_business_officers, { name: "", title: "" }]);
  };

  const updateBusinessOfficer = (index: number, field: string, value: string) => {
    const updated = [...data.debtor_business_officers];
    updated[index] = { ...updated[index], [field]: value };
    onChange("debtor_business_officers", updated);
  };

  const removeBusinessOfficer = (index: number) => {
    onChange("debtor_business_officers", data.debtor_business_officers.filter((_, i) => i !== index));
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Debtor Intelligence Questionnaire
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          The more information you provide, the better our AI can locate the debtor and their assets.
          All fields are optional but highly valuable.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        
        {/* Section 11: Information Recency - FIRST because it's critical */}
        <Collapsible open={sectionsOpen.recency}>
          <SectionHeader 
            icon={Activity} 
            title="Information Recency" 
            subtitle="How recent is your information about the debtor?"
            open={sectionsOpen.recency} 
            onToggle={() => toggleSection('recency')} 
          />
          <CollapsibleContent className="pt-4 space-y-4 px-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>When was the address last verified?</Label>
                <Input
                  type="date"
                  value={data.address_last_verified_date}
                  onChange={(e) => onChange("address_last_verified_date", e.target.value)}
                />
              </div>
              <div>
                <Label>When was employment last verified?</Label>
                <Input
                  type="date"
                  value={data.employment_last_verified_date}
                  onChange={(e) => onChange("employment_last_verified_date", e.target.value)}
                />
              </div>
              <div>
                <Label>How do you know this information?</Label>
                <Select value={data.info_source} onValueChange={(v) => onChange("info_source", v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select source..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="personal_knowledge">Personal Knowledge</SelectItem>
                    <SelectItem value="court_records">Court Records</SelectItem>
                    <SelectItem value="previous_skip_trace">Previous Skip Trace</SelectItem>
                    <SelectItem value="social_media">Social Media</SelectItem>
                    <SelectItem value="original_application">Original Application/Contract</SelectItem>
                    <SelectItem value="client_communication">Direct Communication with Debtor</SelectItem>
                    <SelectItem value="third_party">Third Party</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>How old is your information? (estimate)</Label>
                <Select value={data.information_age_estimate} onValueChange={(v) => onChange("information_age_estimate", v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select age..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="current">Current (within 30 days)</SelectItem>
                    <SelectItem value="recent">Recent (1-6 months)</SelectItem>
                    <SelectItem value="1_year">About 1 year old</SelectItem>
                    <SelectItem value="2_5_years">2-5 years old</SelectItem>
                    <SelectItem value="5_10_years">5-10 years old</SelectItem>
                    <SelectItem value="10_plus_years">10+ years old</SelectItem>
                    <SelectItem value="unknown">Unknown</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Section 1: Basic Identity */}
        <Collapsible open={sectionsOpen.identity}>
          <SectionHeader 
            icon={User} 
            title="Extended Identity Information" 
            subtitle="Names, nicknames, and identity variations"
            open={sectionsOpen.identity} 
            onToggle={() => toggleSection('identity')} 
          />
          <CollapsibleContent className="pt-4 space-y-4 px-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Name Suffix</Label>
                <Select value={data.debtor_name_suffix} onValueChange={(v) => onChange("debtor_name_suffix", v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Jr., Sr., II, III..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Jr.">Jr.</SelectItem>
                    <SelectItem value="Sr.">Sr.</SelectItem>
                    <SelectItem value="II">II</SelectItem>
                    <SelectItem value="III">III</SelectItem>
                    <SelectItem value="IV">IV</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Maiden Name</Label>
                <Input
                  value={data.debtor_maiden_name}
                  onChange={(e) => onChange("debtor_maiden_name", e.target.value)}
                  placeholder="If applicable"
                />
              </div>
              <div>
                <Label>Former/Previous Names</Label>
                <Input
                  value={data.debtor_former_names}
                  onChange={(e) => onChange("debtor_former_names", e.target.value)}
                  placeholder="Previous married names, etc."
                />
              </div>
              <div>
                <Label>Nicknames</Label>
                <Input
                  value={data.debtor_nicknames}
                  onChange={(e) => onChange("debtor_nicknames", e.target.value)}
                  placeholder="Mike, Mikey, etc."
                />
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Section 2: Address & Location History */}
        <Collapsible open={sectionsOpen.address}>
          <SectionHeader 
            icon={MapPin} 
            title="Address & Location History" 
            subtitle="All known addresses and locations"
            open={sectionsOpen.address} 
            onToggle={() => toggleSection('address')} 
          />
          <CollapsibleContent className="pt-4 space-y-4 px-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Known P.O. Boxes</Label>
                <Input
                  value={data.debtor_po_boxes}
                  onChange={(e) => onChange("debtor_po_boxes", e.target.value)}
                  placeholder="Any known P.O. box addresses"
                />
              </div>
              <div>
                <Label>Cities Debtor Travels/Works In</Label>
                <Input
                  value={data.cities_debtor_travels_works}
                  onChange={(e) => onChange("cities_debtor_travels_works", e.target.value)}
                  placeholder="Cities they frequent"
                />
              </div>
              <div>
                <Label>Known Landlord Names</Label>
                <Input
                  value={data.known_landlord_names}
                  onChange={(e) => onChange("known_landlord_names", e.target.value)}
                  placeholder="If debtor rents"
                />
              </div>
              <div>
                <Label>Address Where Legal Papers Were Served</Label>
                <Input
                  value={data.service_of_process_address}
                  onChange={(e) => onChange("service_of_process_address", e.target.value)}
                  placeholder="Successfully served address"
                />
              </div>
              <div className="md:col-span-2">
                <Label>Address on Original Contract/Application</Label>
                <Input
                  value={data.original_contract_address}
                  onChange={(e) => onChange("original_contract_address", e.target.value)}
                  placeholder="Address debtor used when signing contract"
                />
              </div>
            </div>

            {/* Previous Addresses */}
            <div className="space-y-3 mt-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-medium">Previous Known Addresses</Label>
                <Button type="button" variant="outline" size="sm" onClick={addPreviousAddress}>
                  <Plus className="h-4 w-4 mr-1" /> Add Address
                </Button>
              </div>
              {data.previous_addresses.map((addr, idx) => (
                <div key={idx} className="p-3 border rounded-lg space-y-2">
                  <div className="flex justify-between items-start">
                    <span className="text-sm font-medium">Address #{idx + 1}</span>
                    <Button type="button" variant="ghost" size="sm" onClick={() => removePreviousAddress(idx)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    <Input
                      placeholder="Street Address"
                      value={addr.address}
                      onChange={(e) => updatePreviousAddress(idx, "address", e.target.value)}
                      className="col-span-2"
                    />
                    <Input
                      placeholder="City"
                      value={addr.city}
                      onChange={(e) => updatePreviousAddress(idx, "city", e.target.value)}
                    />
                    <Input
                      placeholder="State"
                      value={addr.state}
                      onChange={(e) => updatePreviousAddress(idx, "state", e.target.value)}
                    />
                    <Input
                      placeholder="ZIP"
                      value={addr.zip}
                      onChange={(e) => updatePreviousAddress(idx, "zip", e.target.value)}
                    />
                    <Input
                      placeholder="Approx. dates lived there"
                      value={addr.dates}
                      onChange={(e) => updatePreviousAddress(idx, "dates", e.target.value)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Section 3: Employment */}
        <Collapsible open={sectionsOpen.employment}>
          <SectionHeader 
            icon={Briefcase} 
            title="Employment Information" 
            subtitle="Current and past employment details"
            open={sectionsOpen.employment} 
            onToggle={() => toggleSection('employment')} 
          />
          <CollapsibleContent className="pt-4 space-y-4 px-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Current/Last Known Employer</Label>
                <Input
                  value={data.employer_name}
                  onChange={(e) => onChange("employer_name", e.target.value)}
                  placeholder="Employer name"
                />
              </div>
              <div>
                <Label>Employer Address</Label>
                <Input
                  value={data.employer_address}
                  onChange={(e) => onChange("employer_address", e.target.value)}
                  placeholder="Employer's address"
                />
              </div>
              <div>
                <Label>Employer Phone/HR Contact</Label>
                <Input
                  value={data.employer_phone}
                  onChange={(e) => onChange("employer_phone", e.target.value)}
                  placeholder="Phone or HR contact"
                />
              </div>
              <div>
                <Label>Approximate Employment Dates</Label>
                <Input
                  value={data.employment_dates_approximate}
                  onChange={(e) => onChange("employment_dates_approximate", e.target.value)}
                  placeholder="e.g., 2020-present"
                />
              </div>
              <div>
                <Label>Industry</Label>
                <Select value={data.debtor_industry} onValueChange={(v) => onChange("debtor_industry", v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select industry..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="construction">Construction</SelectItem>
                    <SelectItem value="healthcare">Healthcare/Medical</SelectItem>
                    <SelectItem value="technology">Technology/IT</SelectItem>
                    <SelectItem value="transportation">Transportation/Trucking</SelectItem>
                    <SelectItem value="retail">Retail</SelectItem>
                    <SelectItem value="hospitality">Hospitality/Food Service</SelectItem>
                    <SelectItem value="manufacturing">Manufacturing</SelectItem>
                    <SelectItem value="finance">Finance/Banking</SelectItem>
                    <SelectItem value="education">Education</SelectItem>
                    <SelectItem value="government">Government</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Professional Certifications</Label>
                <Input
                  value={data.debtor_certifications}
                  onChange={(e) => onChange("debtor_certifications", e.target.value)}
                  placeholder="CDL, CNA, cosmetology, etc."
                />
              </div>
              <div>
                <Label>Work Schedule (if known)</Label>
                <Input
                  value={data.debtor_work_schedule}
                  onChange={(e) => onChange("debtor_work_schedule", e.target.value)}
                  placeholder="e.g., Mon-Fri 9-5, night shift"
                />
              </div>
              <div>
                <Label>Known Work Locations</Label>
                <Input
                  value={data.debtor_work_locations}
                  onChange={(e) => onChange("debtor_work_locations", e.target.value)}
                  placeholder="Multiple job sites"
                />
              </div>
              <div className="md:col-span-2">
                <Label>Coworker Names</Label>
                <Input
                  value={data.debtor_coworker_names}
                  onChange={(e) => onChange("debtor_coworker_names", e.target.value)}
                  placeholder="Names of people they work with"
                />
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={data.is_gig_worker}
                  onCheckedChange={(checked) => onChange("is_gig_worker", checked)}
                />
                <Label className="cursor-pointer">Is gig worker/freelancer (Uber, DoorDash, etc.)</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={data.is_self_employed}
                  onCheckedChange={(checked) => onChange("is_self_employed", checked)}
                />
                <Label className="cursor-pointer">Is self-employed</Label>
              </div>
              {data.is_self_employed && (
                <div className="md:col-span-2">
                  <Label>Self-Employment Details</Label>
                  <Input
                    value={data.self_employed_details}
                    onChange={(e) => onChange("self_employed_details", e.target.value)}
                    placeholder="Type of work, business name, etc."
                  />
                </div>
              )}
              <div className="md:col-span-2">
                <Label>Last Known Employer (if unemployed)</Label>
                <Input
                  value={data.last_known_employer}
                  onChange={(e) => onChange("last_known_employer", e.target.value)}
                  placeholder="Previous employer if currently unemployed"
                />
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Section 4: Business/Corporate */}
        <Collapsible open={sectionsOpen.business}>
          <SectionHeader 
            icon={Building} 
            title="Business/Corporate Connections" 
            subtitle="Business ownership and corporate ties"
            open={sectionsOpen.business} 
            onToggle={() => toggleSection('business')} 
          />
          <CollapsibleContent className="pt-4 space-y-4 px-1">
            <div className="flex items-center gap-2 mb-4">
              <Checkbox
                checked={data.debtor_owns_business}
                onCheckedChange={(checked) => onChange("debtor_owns_business", checked)}
              />
              <Label className="cursor-pointer font-medium">Debtor owns or co-owns a business</Label>
            </div>

            {data.debtor_owns_business && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Business Name</Label>
                    <Input
                      value={data.debtor_business_name}
                      onChange={(e) => onChange("debtor_business_name", e.target.value)}
                      placeholder="Legal business name"
                    />
                  </div>
                  <div>
                    <Label>Business Type</Label>
                    <Select value={data.debtor_business_type} onValueChange={(v) => onChange("debtor_business_type", v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sole_proprietorship">Sole Proprietorship</SelectItem>
                        <SelectItem value="llc">LLC</SelectItem>
                        <SelectItem value="corporation">Corporation</SelectItem>
                        <SelectItem value="partnership">Partnership</SelectItem>
                        <SelectItem value="dba">DBA/Trade Name</SelectItem>
                        <SelectItem value="nonprofit">Nonprofit</SelectItem>
                        <SelectItem value="unknown">Unknown</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Business EIN</Label>
                    <Input
                      value={data.debtor_business_ein}
                      onChange={(e) => onChange("debtor_business_ein", e.target.value)}
                      placeholder="XX-XXXXXXX"
                    />
                  </div>
                  <div>
                    <Label>Business Phone</Label>
                    <Input
                      value={data.debtor_business_phone}
                      onChange={(e) => onChange("debtor_business_phone", e.target.value)}
                      placeholder="Business phone"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label>Business Address</Label>
                    <Input
                      value={data.debtor_business_address}
                      onChange={(e) => onChange("debtor_business_address", e.target.value)}
                      placeholder="Street address"
                    />
                  </div>
                  <div>
                    <Label>City</Label>
                    <Input
                      value={data.debtor_business_city}
                      onChange={(e) => onChange("debtor_business_city", e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>State</Label>
                    <Input
                      value={data.debtor_business_state}
                      onChange={(e) => onChange("debtor_business_state", e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>ZIP</Label>
                    <Input
                      value={data.debtor_business_zip}
                      onChange={(e) => onChange("debtor_business_zip", e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Business Website</Label>
                    <Input
                      value={data.debtor_business_website}
                      onChange={(e) => onChange("debtor_business_website", e.target.value)}
                      placeholder="https://..."
                    />
                  </div>
                  <div>
                    <Label>Registered Agent Name</Label>
                    <Input
                      value={data.debtor_registered_agent_name}
                      onChange={(e) => onChange("debtor_registered_agent_name", e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Registered Agent Address</Label>
                    <Input
                      value={data.debtor_registered_agent_address}
                      onChange={(e) => onChange("debtor_registered_agent_address", e.target.value)}
                    />
                  </div>
                </div>

                {/* Business Officers */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-base font-medium">Known Business Officers/Partners</Label>
                    <Button type="button" variant="outline" size="sm" onClick={addBusinessOfficer}>
                      <Plus className="h-4 w-4 mr-1" /> Add Officer
                    </Button>
                  </div>
                  {data.debtor_business_officers.map((officer, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <Input
                        placeholder="Name"
                        value={officer.name}
                        onChange={(e) => updateBusinessOfficer(idx, "name", e.target.value)}
                        className="flex-1"
                      />
                      <Input
                        placeholder="Title (CEO, Partner, etc.)"
                        value={officer.title}
                        onChange={(e) => updateBusinessOfficer(idx, "title", e.target.value)}
                        className="flex-1"
                      />
                      <Button type="button" variant="ghost" size="sm" onClick={() => removeBusinessOfficer(idx)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <Checkbox
                    checked={data.has_business_vehicles}
                    onCheckedChange={(checked) => onChange("has_business_vehicles", checked)}
                  />
                  <Label className="cursor-pointer">Business has vehicles/signage</Label>
                </div>
                {data.has_business_vehicles && (
                  <div>
                    <Label>Business Vehicles Description</Label>
                    <Textarea
                      value={data.business_vehicles_description}
                      onChange={(e) => onChange("business_vehicles_description", e.target.value)}
                      placeholder="Work trucks, vans, signage, etc."
                    />
                  </div>
                )}
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>

        {/* Section 5: Vehicles */}
        <Collapsible open={sectionsOpen.vehicles}>
          <SectionHeader 
            icon={Car} 
            title="Vehicle Information" 
            subtitle="Personal and commercial vehicles"
            open={sectionsOpen.vehicles} 
            onToggle={() => toggleSection('vehicles')} 
          />
          <CollapsibleContent className="pt-4 space-y-4 px-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Label>Vehicle Description</Label>
                <Input
                  value={data.vehicle_description}
                  onChange={(e) => onChange("vehicle_description", e.target.value)}
                  placeholder="Year, make, model (e.g., 2019 Ford F-150)"
                />
              </div>
              <div>
                <Label>License Plate</Label>
                <Input
                  value={data.vehicle_license_plate}
                  onChange={(e) => onChange("vehicle_license_plate", e.target.value)}
                  placeholder="Plate number"
                />
              </div>
              <div>
                <Label>Vehicle Color</Label>
                <Input
                  value={data.vehicle_color}
                  onChange={(e) => onChange("vehicle_color", e.target.value)}
                  placeholder="Color"
                />
              </div>
              <div className="md:col-span-2">
                <Label>Recreational Vehicles</Label>
                <Textarea
                  value={data.recreational_vehicles}
                  onChange={(e) => onChange("recreational_vehicles", e.target.value)}
                  placeholder="Boats, ATVs, RVs, motorcycles, etc."
                />
              </div>
              <div className="md:col-span-2">
                <Label>Commercial/Work Vehicles</Label>
                <Textarea
                  value={data.commercial_vehicles}
                  onChange={(e) => onChange("commercial_vehicles", e.target.value)}
                  placeholder="Work trucks, equipment trailers, etc."
                />
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={data.drives_for_work}
                  onCheckedChange={(checked) => onChange("drives_for_work", checked)}
                />
                <Label className="cursor-pointer">Drives for work (delivery, transportation, etc.)</Label>
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Section 6: Financial/Banking */}
        <Collapsible open={sectionsOpen.financial}>
          <SectionHeader 
            icon={DollarSign} 
            title="Financial/Banking Clues" 
            subtitle="Bank information and payment apps"
            open={sectionsOpen.financial} 
            onToggle={() => toggleSection('financial')} 
          />
          <CollapsibleContent className="pt-4 space-y-4 px-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Known Bank Name</Label>
                <Input
                  value={data.known_bank_name}
                  onChange={(e) => onChange("known_bank_name", e.target.value)}
                  placeholder="Bank they mentioned or use"
                />
              </div>
              <div>
                <Label>Direct Deposit Bank</Label>
                <Input
                  value={data.direct_deposit_bank}
                  onChange={(e) => onChange("direct_deposit_bank", e.target.value)}
                  placeholder="Bank from payroll/employment"
                />
              </div>
              <div>
                <Label>Payment App Usernames</Label>
                <Input
                  value={data.payment_app_usernames}
                  onChange={(e) => onChange("payment_app_usernames", e.target.value)}
                  placeholder="Venmo, CashApp, PayPal usernames"
                />
              </div>
              <div>
                <Label>Bank from Bounced Check</Label>
                <Input
                  value={data.bounced_check_bank}
                  onChange={(e) => onChange("bounced_check_bank", e.target.value)}
                  placeholder="If you received a bad check"
                />
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={data.receives_government_benefits}
                  onCheckedChange={(checked) => onChange("receives_government_benefits", checked)}
                />
                <Label className="cursor-pointer">Receives government benefits/checks</Label>
              </div>
              <div>
                <Label>Safe Deposit Box?</Label>
                <Select value={data.has_safe_deposit_box} onValueChange={(v) => onChange("has_safe_deposit_box", v)}>
                  <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="yes">Yes</SelectItem>
                    <SelectItem value="no">No</SelectItem>
                    <SelectItem value="unknown">Unknown</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Uses Cryptocurrency?</Label>
                <Input
                  value={data.uses_cryptocurrency}
                  onChange={(e) => onChange("uses_cryptocurrency", e.target.value)}
                  placeholder="Bitcoin, Coinbase, etc."
                />
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Section 7: Social Media */}
        <Collapsible open={sectionsOpen.social}>
          <SectionHeader 
            icon={Share2} 
            title="Social Media & Digital" 
            subtitle="Online presence and contact info"
            open={sectionsOpen.social} 
            onToggle={() => toggleSection('social')} 
          />
          <CollapsibleContent className="pt-4 space-y-4 px-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Facebook Profile URL</Label>
                <Input
                  value={data.debtor_facebook_url}
                  onChange={(e) => onChange("debtor_facebook_url", e.target.value)}
                  placeholder="https://facebook.com/..."
                />
              </div>
              <div>
                <Label>LinkedIn Profile URL</Label>
                <Input
                  value={data.debtor_linkedin_url}
                  onChange={(e) => onChange("debtor_linkedin_url", e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                />
              </div>
              <div>
                <Label>Instagram Handle</Label>
                <Input
                  value={data.debtor_instagram_handle}
                  onChange={(e) => onChange("debtor_instagram_handle", e.target.value)}
                  placeholder="@username"
                />
              </div>
              <div>
                <Label>Other Social Media</Label>
                <Input
                  value={data.debtor_other_social}
                  onChange={(e) => onChange("debtor_other_social", e.target.value)}
                  placeholder="TikTok, Twitter, etc."
                />
              </div>
              <div>
                <Label>Known Email Addresses</Label>
                <Input
                  value={data.known_email_addresses}
                  onChange={(e) => onChange("known_email_addresses", e.target.value)}
                  placeholder="All known emails"
                />
              </div>
              <div>
                <Label>Known Phone Numbers</Label>
                <Input
                  value={data.known_phone_numbers}
                  onChange={(e) => onChange("known_phone_numbers", e.target.value)}
                  placeholder="All known phone numbers"
                />
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Section 8: Relationships */}
        <Collapsible open={sectionsOpen.relationships}>
          <SectionHeader 
            icon={Heart} 
            title="Relationship Network" 
            subtitle="Family, associates, and connections"
            open={sectionsOpen.relationships} 
            onToggle={() => toggleSection('relationships')} 
          />
          <CollapsibleContent className="pt-4 space-y-4 px-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Spouse Name</Label>
                <Input
                  value={data.debtor_spouse_name}
                  onChange={(e) => onChange("debtor_spouse_name", e.target.value)}
                  placeholder="Current spouse"
                />
              </div>
              <div>
                <Label>Ex-Spouse Name</Label>
                <Input
                  value={data.debtor_ex_spouse_name}
                  onChange={(e) => onChange("debtor_ex_spouse_name", e.target.value)}
                  placeholder="Former spouse"
                />
              </div>
              <div>
                <Label>Parents' Names</Label>
                <Input
                  value={data.debtor_parents_names}
                  onChange={(e) => onChange("debtor_parents_names", e.target.value)}
                  placeholder="Mother and/or father"
                />
              </div>
              <div>
                <Label>Adult Children</Label>
                <Input
                  value={data.debtor_adult_children}
                  onChange={(e) => onChange("debtor_adult_children", e.target.value)}
                  placeholder="Names of adult children"
                />
              </div>
              <div>
                <Label>Roommates</Label>
                <Input
                  value={data.debtor_roommates}
                  onChange={(e) => onChange("debtor_roommates", e.target.value)}
                  placeholder="Current or past roommates"
                />
              </div>
              <div>
                <Label>Loan Co-signers</Label>
                <Input
                  value={data.loan_cosigners}
                  onChange={(e) => onChange("loan_cosigners", e.target.value)}
                  placeholder="Anyone who co-signed loans"
                />
              </div>
              <div>
                <Label>Property Co-owners</Label>
                <Input
                  value={data.property_coowners}
                  onChange={(e) => onChange("property_coowners", e.target.value)}
                  placeholder="Joint property owners"
                />
              </div>
              <div>
                <Label>Other Known Associates</Label>
                <Input
                  value={data.known_associates}
                  onChange={(e) => onChange("known_associates", e.target.value)}
                  placeholder="Business partners, friends, etc."
                />
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Section 9: Behavioral/Habits */}
        <Collapsible open={sectionsOpen.behavioral}>
          <SectionHeader 
            icon={Activity} 
            title="Behavioral Information" 
            subtitle="Habits, hobbies, and patterns"
            open={sectionsOpen.behavioral} 
            onToggle={() => toggleSection('behavioral')} 
          />
          <CollapsibleContent className="pt-4 space-y-4 px-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Known Hobbies</Label>
                <Input
                  value={data.known_hobbies}
                  onChange={(e) => onChange("known_hobbies", e.target.value)}
                  placeholder="Fishing, golf, gaming, etc."
                />
              </div>
              <div>
                <Label>Favorite Locations</Label>
                <Input
                  value={data.favorite_locations}
                  onChange={(e) => onChange("favorite_locations", e.target.value)}
                  placeholder="Bars, restaurants, hangouts"
                />
              </div>
              <div>
                <Label>Organizations/Churches</Label>
                <Input
                  value={data.organizations_churches}
                  onChange={(e) => onChange("organizations_churches", e.target.value)}
                  placeholder="Clubs, churches, associations"
                />
              </div>
              <div>
                <Label>Children's Schools</Label>
                <Input
                  value={data.children_schools}
                  onChange={(e) => onChange("children_schools", e.target.value)}
                  placeholder="Schools their kids attend"
                />
              </div>
              <div>
                <Label>Known Travel Patterns</Label>
                <Input
                  value={data.known_travel_patterns}
                  onChange={(e) => onChange("known_travel_patterns", e.target.value)}
                  placeholder="Regular trips, commute routes"
                />
              </div>
              <div>
                <Label>Gym Memberships</Label>
                <Input
                  value={data.gym_memberships}
                  onChange={(e) => onChange("gym_memberships", e.target.value)}
                  placeholder="Gyms they attend"
                />
              </div>
              <div className="md:col-span-2">
                <Label>Work Uniform/Clothing Description</Label>
                <Input
                  value={data.uniform_description}
                  onChange={(e) => onChange("uniform_description", e.target.value)}
                  placeholder="Scrubs, hard hat, company logo shirt, etc."
                />
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Section 10: Legal History */}
        <Collapsible open={sectionsOpen.legal}>
          <SectionHeader 
            icon={Scale} 
            title="Legal History" 
            subtitle="Bankruptcy, court history, major events"
            open={sectionsOpen.legal} 
            onToggle={() => toggleSection('legal')} 
          />
          <CollapsibleContent className="pt-4 space-y-4 px-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Bankruptcy Chapter (if filed)</Label>
                <Select value={data.bankruptcy_chapter} onValueChange={(v) => onChange("bankruptcy_chapter", v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select chapter..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="chapter_7">Chapter 7</SelectItem>
                    <SelectItem value="chapter_11">Chapter 11</SelectItem>
                    <SelectItem value="chapter_13">Chapter 13</SelectItem>
                    <SelectItem value="unknown">Unknown</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Bankruptcy Case Number</Label>
                <Input
                  value={data.bankruptcy_case_number}
                  onChange={(e) => onChange("bankruptcy_case_number", e.target.value)}
                  placeholder="If known"
                />
              </div>
              <div>
                <Label>Address Where Successfully Served</Label>
                <Input
                  value={data.successfully_served_address}
                  onChange={(e) => onChange("successfully_served_address", e.target.value)}
                  placeholder="Previous successful service address"
                />
              </div>
              <div>
                <Label>Known Major Life Events</Label>
                <Input
                  value={data.known_major_life_events}
                  onChange={(e) => onChange("known_major_life_events", e.target.value)}
                  placeholder="Recent divorce, job loss, move, etc."
                />
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={data.employed_at_judgment_time === true}
                  onCheckedChange={(checked) => onChange("employed_at_judgment_time", checked ? true : null)}
                />
                <Label className="cursor-pointer">Was employed at time of judgment</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={data.debtor_appeared_in_court === true}
                  onCheckedChange={(checked) => onChange("debtor_appeared_in_court", checked ? true : null)}
                />
                <Label className="cursor-pointer">Debtor appeared in court</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={data.used_different_names_contracts}
                  onCheckedChange={(checked) => onChange("used_different_names_contracts", checked)}
                />
                <Label className="cursor-pointer">Used different names on contracts</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={data.debtor_moved_out_of_country}
                  onCheckedChange={(checked) => onChange("debtor_moved_out_of_country", checked)}
                />
                <Label className="cursor-pointer">Debtor moved out of country</Label>
              </div>
              <div>
                <Label>Child Support Obligations</Label>
                <Input
                  value={data.child_support_obligations}
                  onChange={(e) => onChange("child_support_obligations", e.target.value)}
                  placeholder="Amount, frequency (takes priority over garnishment)"
                />
              </div>
              <div>
                <Label>Divorce Details</Label>
                <Input
                  value={data.divorce_details}
                  onChange={(e) => onChange("divorce_details", e.target.value)}
                  placeholder="State, year, relevant asset division"
                />
              </div>
              <div className="md:col-span-2">
                <Label>Prior Enforcement Attempts</Label>
                <Textarea
                  value={data.prior_enforcement_attempts}
                  onChange={(e) => onChange("prior_enforcement_attempts", e.target.value)}
                  placeholder="Any prior attempts to collect (garnishment, levy, etc.)"
                />
              </div>
              <div>
                <Label>Has Debtor Paid Before?</Label>
                <Select value={data.has_paid_before} onValueChange={(v) => onChange("has_paid_before", v)}>
                  <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="yes">Yes</SelectItem>
                    <SelectItem value="no">No</SelectItem>
                    <SelectItem value="partial">Partial payments</SelectItem>
                    <SelectItem value="unknown">Unknown</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Debtor Hostility Level</Label>
                <Select value={data.debtor_hostility_level} onValueChange={(v) => onChange("debtor_hostility_level", v)}>
                  <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cooperative">Cooperative</SelectItem>
                    <SelectItem value="evasive">Evasive</SelectItem>
                    <SelectItem value="hostile">Hostile</SelectItem>
                    <SelectItem value="unknown">Unknown</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={data.threatened_bankruptcy}
                  onCheckedChange={(checked) => onChange("threatened_bankruptcy", checked)}
                />
                <Label className="cursor-pointer">Debtor has threatened bankruptcy</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={data.recently_moved}
                  onCheckedChange={(checked) => onChange("recently_moved", checked)}
                />
                <Label className="cursor-pointer">Debtor recently moved</Label>
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Section 11: Real Property & Income Streams */}
        <Collapsible open={sectionsOpen.property_income}>
          <SectionHeader 
            icon={Home} 
            title="Real Property & Income Streams" 
            subtitle="Property ownership and additional income sources"
            open={sectionsOpen.property_income} 
            onToggle={() => toggleSection('property_income')} 
          />
          <CollapsibleContent className="pt-4 space-y-4 px-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Label>Known Property Address</Label>
                <Input
                  value={data.known_property_address}
                  onChange={(e) => onChange("known_property_address", e.target.value)}
                  placeholder="Address of property debtor owns"
                />
              </div>
              <div>
                <Label>Owned or Rented?</Label>
                <Select value={data.property_owned_or_rented} onValueChange={(v) => onChange("property_owned_or_rented", v)}>
                  <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="owned">Owned</SelectItem>
                    <SelectItem value="rented">Rented</SelectItem>
                    <SelectItem value="unknown">Unknown</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Rental Income Amount</Label>
                <Input
                  value={data.rental_income_amount}
                  onChange={(e) => onChange("rental_income_amount", e.target.value)}
                  placeholder="Monthly rental income if landlord"
                />
              </div>
              <div>
                <Label>Tenants / Property Manager</Label>
                <Input
                  value={data.tenants_or_manager}
                  onChange={(e) => onChange("tenants_or_manager", e.target.value)}
                  placeholder="Names of tenants or property manager"
                />
              </div>
              <div>
                <Label>Known Income Streams</Label>
                <Textarea
                  value={data.known_income_streams}
                  onChange={(e) => onChange("known_income_streams", e.target.value)}
                  placeholder="Commissions, royalties, contractual income, etc."
                />
              </div>
              <div>
                <Label>Accounts Receivable / Clients</Label>
                <Textarea
                  value={data.accounts_receivable_info}
                  onChange={(e) => onChange("accounts_receivable_info", e.target.value)}
                  placeholder="Known clients/customers who owe the debtor money"
                />
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

      </CardContent>
    </Card>
  );
}
