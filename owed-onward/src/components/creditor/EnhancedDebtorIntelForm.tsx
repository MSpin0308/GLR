import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Plus, X, Building, Globe, Users, MapPin, Car, Landmark, Calendar } from "lucide-react";
import { SUPPORTED_STATES } from "@/lib/stateConfig";

export interface PreviousAddress {
  address_line1: string;
  city: string;
  state: string;
  zip_code: string;
  approximate_dates: string;
}

export interface KnownAssociate {
  name: string;
  relationship: string;
  notes: string;
}

export interface BusinessOfficer {
  name: string;
  title: string;
}

export interface EnhancedDebtorData {
  // Information Recency
  address_last_verified_date: string;
  employment_last_verified_date: string;
  info_source: string;
  
  // Social Media & Contact Intelligence
  debtor_facebook_url: string;
  debtor_linkedin_url: string;
  debtor_instagram_handle: string;
  debtor_other_social: string;
  known_bank_name: string;
  vehicle_license_plate: string;
  vehicle_description: string;
  employer_address: string;
  employer_phone: string;
  
  // Previous Addresses
  previous_addresses: PreviousAddress[];
  
  // Known Associates
  known_relatives: string;
  known_roommates: string;
  known_coworkers: string;
  known_business_partners: string;
  
  // Business Debtor Info (if applicable)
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
  debtor_business_officers: BusinessOfficer[];
}

interface EnhancedDebtorIntelFormProps {
  data: EnhancedDebtorData;
  onChange: (field: string, value: any) => void;
  isBusinessDebtor?: boolean;
}

export function EnhancedDebtorIntelForm({ data, onChange, isBusinessDebtor = false }: EnhancedDebtorIntelFormProps) {
  // Handle previous address changes
  const addPreviousAddress = () => {
    const newAddresses = [...data.previous_addresses, { 
      address_line1: '', 
      city: '', 
      state: '', 
      zip_code: '',
      approximate_dates: ''
    }];
    onChange('previous_addresses', newAddresses);
  };

  const removePreviousAddress = (index: number) => {
    const newAddresses = data.previous_addresses.filter((_, i) => i !== index);
    onChange('previous_addresses', newAddresses);
  };

  const updatePreviousAddress = (index: number, field: string, value: string) => {
    const newAddresses = [...data.previous_addresses];
    newAddresses[index] = { ...newAddresses[index], [field]: value };
    onChange('previous_addresses', newAddresses);
  };

  // Handle business officers
  const addBusinessOfficer = () => {
    const newOfficers = [...data.debtor_business_officers, { name: '', title: '' }];
    onChange('debtor_business_officers', newOfficers);
  };

  const removeBusinessOfficer = (index: number) => {
    const newOfficers = data.debtor_business_officers.filter((_, i) => i !== index);
    onChange('debtor_business_officers', newOfficers);
  };

  const updateBusinessOfficer = (index: number, field: string, value: string) => {
    const newOfficers = [...data.debtor_business_officers];
    newOfficers[index] = { ...newOfficers[index], [field]: value };
    onChange('debtor_business_officers', newOfficers);
  };

  return (
    <div className="space-y-6">
      {/* Information Recency - Critical for AI weighting */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Information Recency
          </CardTitle>
          <CardDescription>
            Help us understand how current this information is (judgments can be 1-20 years old)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="address_last_verified_date">Address Last Verified</Label>
              <Input
                id="address_last_verified_date"
                type="date"
                value={data.address_last_verified_date || ''}
                onChange={(e) => onChange('address_last_verified_date', e.target.value)}
              />
              <p className="text-xs text-muted-foreground mt-1">When did you last confirm this address?</p>
            </div>
            <div>
              <Label htmlFor="employment_last_verified_date">Employment Last Verified</Label>
              <Input
                id="employment_last_verified_date"
                type="date"
                value={data.employment_last_verified_date || ''}
                onChange={(e) => onChange('employment_last_verified_date', e.target.value)}
              />
              <p className="text-xs text-muted-foreground mt-1">When did you last confirm this employment?</p>
            </div>
            <div>
              <Label htmlFor="info_source">How do you know this information?</Label>
              <Select 
                value={data.info_source || ''} 
                onValueChange={(value) => onChange('info_source', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select source..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="personal_knowledge">Personal Knowledge</SelectItem>
                  <SelectItem value="court_records">Court Records</SelectItem>
                  <SelectItem value="prior_skip_trace">Prior Skip Trace</SelectItem>
                  <SelectItem value="social_media">Social Media</SelectItem>
                  <SelectItem value="business_records">Business Records</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Social Media & Digital Intelligence */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Globe className="h-4 w-4" />
            Social Media & Digital Intelligence
          </CardTitle>
          <CardDescription>
            Social media profiles help our AI verify identity and discover assets
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="debtor_facebook_url">Facebook Profile URL</Label>
              <Input
                id="debtor_facebook_url"
                value={data.debtor_facebook_url || ''}
                onChange={(e) => onChange('debtor_facebook_url', e.target.value)}
                placeholder="https://facebook.com/username"
              />
            </div>
            <div>
              <Label htmlFor="debtor_linkedin_url">LinkedIn Profile URL</Label>
              <Input
                id="debtor_linkedin_url"
                value={data.debtor_linkedin_url || ''}
                onChange={(e) => onChange('debtor_linkedin_url', e.target.value)}
                placeholder="https://linkedin.com/in/username"
              />
            </div>
            <div>
              <Label htmlFor="debtor_instagram_handle">Instagram Handle</Label>
              <Input
                id="debtor_instagram_handle"
                value={data.debtor_instagram_handle || ''}
                onChange={(e) => onChange('debtor_instagram_handle', e.target.value)}
                placeholder="@username"
              />
            </div>
            <div>
              <Label htmlFor="debtor_other_social">Other Social Media</Label>
              <Input
                id="debtor_other_social"
                value={data.debtor_other_social || ''}
                onChange={(e) => onChange('debtor_other_social', e.target.value)}
                placeholder="Twitter, TikTok, etc."
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Additional Asset Clues */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Car className="h-4 w-4" />
            Additional Asset Clues
          </CardTitle>
          <CardDescription>
            Any information about vehicles, bank accounts, or employer details
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="known_bank_name">Known Bank Name</Label>
              <Input
                id="known_bank_name"
                value={data.known_bank_name || ''}
                onChange={(e) => onChange('known_bank_name', e.target.value)}
                placeholder="e.g., Chase, Wells Fargo"
              />
              <p className="text-xs text-muted-foreground mt-1">If you've received checks from them</p>
            </div>
            <div>
              <Label htmlFor="vehicle_license_plate">Vehicle License Plate</Label>
              <Input
                id="vehicle_license_plate"
                value={data.vehicle_license_plate || ''}
                onChange={(e) => onChange('vehicle_license_plate', e.target.value)}
                placeholder="ABC-1234"
              />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="vehicle_description">Vehicle Description</Label>
              <Input
                id="vehicle_description"
                value={data.vehicle_description || ''}
                onChange={(e) => onChange('vehicle_description', e.target.value)}
                placeholder="e.g., Red 2020 Ford F-150"
              />
            </div>
            <div>
              <Label htmlFor="employer_address">Employer Address</Label>
              <Input
                id="employer_address"
                value={data.employer_address || ''}
                onChange={(e) => onChange('employer_address', e.target.value)}
                placeholder="Full employer address if known"
              />
            </div>
            <div>
              <Label htmlFor="employer_phone">Employer Phone</Label>
              <Input
                id="employer_phone"
                value={data.employer_phone || ''}
                onChange={(e) => onChange('employer_phone', e.target.value)}
                placeholder="(555) 123-4567"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Previous Addresses */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            Previous Known Addresses
          </CardTitle>
          <CardDescription>
            Address history helps our AI trace the debtor's movement patterns
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {data.previous_addresses.map((addr, index) => (
            <div key={index} className="p-3 border rounded-lg relative">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute top-2 right-2 h-6 w-6 p-0"
                onClick={() => removePreviousAddress(index)}
              >
                <X className="h-4 w-4" />
              </Button>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pr-8">
                <div className="col-span-2">
                  <Label>Address</Label>
                  <Input
                    value={addr.address_line1}
                    onChange={(e) => updatePreviousAddress(index, 'address_line1', e.target.value)}
                    placeholder="Street address"
                  />
                </div>
                <div>
                  <Label>City</Label>
                  <Input
                    value={addr.city}
                    onChange={(e) => updatePreviousAddress(index, 'city', e.target.value)}
                    placeholder="City"
                  />
                </div>
                <div>
                  <Label>State</Label>
                  <Select 
                    value={addr.state} 
                    onValueChange={(value) => updatePreviousAddress(index, 'state', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="State" />
                    </SelectTrigger>
                    <SelectContent>
                      {SUPPORTED_STATES.map(state => (
                        <SelectItem key={state.code} value={state.code}>
                          {state.code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Zip Code</Label>
                  <Input
                    value={addr.zip_code}
                    onChange={(e) => updatePreviousAddress(index, 'zip_code', e.target.value)}
                    placeholder="54494"
                  />
                </div>
                <div className="col-span-2 md:col-span-3">
                  <Label>Approximate Dates Lived There</Label>
                  <Input
                    value={addr.approximate_dates}
                    onChange={(e) => updatePreviousAddress(index, 'approximate_dates', e.target.value)}
                    placeholder="e.g., 2018-2020 or Before 2019"
                  />
                </div>
              </div>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addPreviousAddress}
            className="w-full"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Previous Address
          </Button>
        </CardContent>
      </Card>

      {/* Known Associates/Relationships */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="h-4 w-4" />
            Known Associates & Relationships
          </CardTitle>
          <CardDescription>
            Family members and associates can help locate the debtor
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="known_relatives">Known Relatives</Label>
              <Textarea
                id="known_relatives"
                value={data.known_relatives || ''}
                onChange={(e) => onChange('known_relatives', e.target.value)}
                placeholder="Names of parents, siblings, children, etc."
                rows={2}
              />
            </div>
            <div>
              <Label htmlFor="known_roommates">Known Roommates</Label>
              <Textarea
                id="known_roommates"
                value={data.known_roommates || ''}
                onChange={(e) => onChange('known_roommates', e.target.value)}
                placeholder="Current or past roommates"
                rows={2}
              />
            </div>
            <div>
              <Label htmlFor="known_coworkers">Known Coworkers</Label>
              <Textarea
                id="known_coworkers"
                value={data.known_coworkers || ''}
                onChange={(e) => onChange('known_coworkers', e.target.value)}
                placeholder="People they work with"
                rows={2}
              />
            </div>
            <div>
              <Label htmlFor="known_business_partners">Known Business Partners</Label>
              <Textarea
                id="known_business_partners"
                value={data.known_business_partners || ''}
                onChange={(e) => onChange('known_business_partners', e.target.value)}
                placeholder="Business associates or partners"
                rows={2}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Business Debtor Section - Shows for business judgments OR if debtor owns a business */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Building className="h-4 w-4" />
            Business Information
          </CardTitle>
          <CardDescription>
            {isBusinessDebtor 
              ? "Provide details about the business judgment debtor"
              : "If the debtor owns or operates a business (helps locate assets)"
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!isBusinessDebtor && (
            <div className="flex items-center space-x-2 mb-4">
              <Checkbox 
                id="debtor_owns_business" 
                checked={data.debtor_owns_business}
                onCheckedChange={(checked) => onChange('debtor_owns_business', checked as boolean)}
              />
              <Label htmlFor="debtor_owns_business" className="font-normal cursor-pointer">
                Debtor owns or operates a business
              </Label>
            </div>
          )}

          {(isBusinessDebtor || data.debtor_owns_business) && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="debtor_business_name">Business Name *</Label>
                  <Input
                    id="debtor_business_name"
                    value={data.debtor_business_name || ''}
                    onChange={(e) => onChange('debtor_business_name', e.target.value)}
                    placeholder="Full legal business name"
                  />
                </div>
                <div>
                  <Label htmlFor="debtor_business_type">Business Type</Label>
                  <Select 
                    value={data.debtor_business_type || ''} 
                    onValueChange={(value) => onChange('debtor_business_type', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="llc">LLC</SelectItem>
                      <SelectItem value="corporation">Corporation</SelectItem>
                      <SelectItem value="partnership">Partnership</SelectItem>
                      <SelectItem value="sole_proprietorship">Sole Proprietorship</SelectItem>
                      <SelectItem value="nonprofit">Nonprofit</SelectItem>
                      <SelectItem value="unknown">Unknown</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="debtor_business_ein">Business EIN</Label>
                  <Input
                    id="debtor_business_ein"
                    value={data.debtor_business_ein || ''}
                    onChange={(e) => onChange('debtor_business_ein', e.target.value)}
                    placeholder="XX-XXXXXXX"
                  />
                </div>
                <div>
                  <Label htmlFor="debtor_business_phone">Business Phone</Label>
                  <Input
                    id="debtor_business_phone"
                    value={data.debtor_business_phone || ''}
                    onChange={(e) => onChange('debtor_business_phone', e.target.value)}
                    placeholder="(555) 123-4567"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="col-span-2">
                  <Label htmlFor="debtor_business_address">Business Address</Label>
                  <Input
                    id="debtor_business_address"
                    value={data.debtor_business_address || ''}
                    onChange={(e) => onChange('debtor_business_address', e.target.value)}
                    placeholder="Street address"
                  />
                </div>
                <div>
                  <Label htmlFor="debtor_business_city">City</Label>
                  <Input
                    id="debtor_business_city"
                    value={data.debtor_business_city || ''}
                    onChange={(e) => onChange('debtor_business_city', e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="debtor_business_state">State</Label>
                  <Select 
                    value={data.debtor_business_state || ''} 
                    onValueChange={(value) => onChange('debtor_business_state', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="State" />
                    </SelectTrigger>
                    <SelectContent>
                      {SUPPORTED_STATES.map(state => (
                        <SelectItem key={state.code} value={state.code}>
                          {state.code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="debtor_business_zip">Zip Code</Label>
                  <Input
                    id="debtor_business_zip"
                    value={data.debtor_business_zip || ''}
                    onChange={(e) => onChange('debtor_business_zip', e.target.value)}
                  />
                </div>
                <div className="col-span-2 md:col-span-3">
                  <Label htmlFor="debtor_business_website">Business Website</Label>
                  <Input
                    id="debtor_business_website"
                    value={data.debtor_business_website || ''}
                    onChange={(e) => onChange('debtor_business_website', e.target.value)}
                    placeholder="https://example.com"
                  />
                </div>
              </div>

              {/* Registered Agent */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="debtor_registered_agent_name">Registered Agent Name</Label>
                  <Input
                    id="debtor_registered_agent_name"
                    value={data.debtor_registered_agent_name || ''}
                    onChange={(e) => onChange('debtor_registered_agent_name', e.target.value)}
                    placeholder="Name of registered agent"
                  />
                </div>
                <div>
                  <Label htmlFor="debtor_registered_agent_address">Registered Agent Address</Label>
                  <Input
                    id="debtor_registered_agent_address"
                    value={data.debtor_registered_agent_address || ''}
                    onChange={(e) => onChange('debtor_registered_agent_address', e.target.value)}
                    placeholder="Full address"
                  />
                </div>
              </div>

              {/* Business Officers */}
              <div>
                <Label className="mb-2 block">Business Officers / Owners</Label>
                {data.debtor_business_officers.map((officer, index) => (
                  <div key={index} className="flex gap-2 mb-2">
                    <Input
                      value={officer.name}
                      onChange={(e) => updateBusinessOfficer(index, 'name', e.target.value)}
                      placeholder="Name"
                      className="flex-1"
                    />
                    <Input
                      value={officer.title}
                      onChange={(e) => updateBusinessOfficer(index, 'title', e.target.value)}
                      placeholder="Title (CEO, Owner, etc.)"
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeBusinessOfficer(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addBusinessOfficer}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Officer/Owner
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export const initialEnhancedDebtorData: EnhancedDebtorData = {
  address_last_verified_date: '',
  employment_last_verified_date: '',
  info_source: '',
  debtor_facebook_url: '',
  debtor_linkedin_url: '',
  debtor_instagram_handle: '',
  debtor_other_social: '',
  known_bank_name: '',
  vehicle_license_plate: '',
  vehicle_description: '',
  employer_address: '',
  employer_phone: '',
  previous_addresses: [],
  known_relatives: '',
  known_roommates: '',
  known_coworkers: '',
  known_business_partners: '',
  debtor_owns_business: false,
  debtor_business_name: '',
  debtor_business_type: '',
  debtor_business_ein: '',
  debtor_business_address: '',
  debtor_business_city: '',
  debtor_business_state: '',
  debtor_business_zip: '',
  debtor_business_phone: '',
  debtor_business_website: '',
  debtor_registered_agent_name: '',
  debtor_registered_agent_address: '',
  debtor_business_officers: [],
};
