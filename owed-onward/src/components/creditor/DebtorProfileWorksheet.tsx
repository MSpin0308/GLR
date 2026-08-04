import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";

interface DebtorProfileWorksheetProps {
  data: DebtorProfileData;
  onChange: (field: string, value: any) => void;
  collapsible?: boolean; // Default true for backward compatibility
  compact?: boolean; // For batch submission with smaller spacing
}

export interface DebtorProfileData {
  // Living Situation
  owns_home: boolean;
  home_address: string;
  home_value_estimate: number | null;
  rents_home: boolean;
  rents_apartment: boolean;
  apartment_address: string;
  lives_out_of_state: boolean;
  out_of_state_location: string;
  
  // Employment
  is_employed: boolean;
  employer_name: string;
  employer_occupation: string;
  is_self_employed: boolean;
  self_employed_occupation: string;
  is_unemployed: boolean;
  last_known_employer: string;
  
  // Assets
  owns_car: boolean;
  car_year: string;
  car_make: string;
  car_model: string;
  owns_additional_cars: boolean;
  additional_cars_description: string;
  owns_boat: boolean;
  boat_description: string;
  owns_real_estate: boolean;
  real_estate_description: string;
  owns_rental_property: boolean;
  rental_address: string;
  rental_property_description: string;
  
  // Business & Legal
  is_business_partner: boolean;
  business_partner_description: string;
  doing_business_as: string;
  is_incorporated: boolean;
  has_written_check: boolean;
  has_judgments_against_others: boolean;
  is_fugitive: boolean;
  is_military: boolean;
  
  // Bankruptcy & Enforcement
  has_filed_bankruptcy: boolean;
  intends_to_file_bankruptcy: boolean;
  prior_liens_description: string;
  prior_garnishments_description: string;
  
  // Additional Notes
  additional_notes: string;
}

export function DebtorProfileWorksheet({ data, onChange, collapsible = true, compact = false }: DebtorProfileWorksheetProps) {
  const [isOpen, setIsOpen] = useState(!collapsible); // Start open if not collapsible

  const handleCheckboxChange = (field: string, checked: boolean) => {
    onChange(field, checked);
  };

  const content = (
    <CardContent className={`space-y-6 ${compact ? 'space-y-4' : ''}`}>
      {/* Living Situation */}
      <div className="space-y-4">
        <h4 className="font-semibold text-sm text-primary">Living Situation</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="owns_home" 
              checked={data.owns_home}
              onCheckedChange={(checked) => handleCheckboxChange("owns_home", checked as boolean)}
            />
            <Label htmlFor="owns_home" className="font-normal cursor-pointer">Owns home</Label>
          </div>
          {data.owns_home && (
            <>
              <div className="md:col-span-2">
                <Label htmlFor="home_address">Home Address</Label>
                <Input
                  id="home_address"
                  value={data.home_address}
                  onChange={(e) => onChange("home_address", e.target.value)}
                  placeholder="Full address if known"
                />
              </div>
              <div>
                <Label htmlFor="home_value_estimate">Estimated Home Value</Label>
                <Input
                  id="home_value_estimate"
                  type="number"
                  value={data.home_value_estimate || ""}
                  onChange={(e) => onChange("home_value_estimate", e.target.value ? parseFloat(e.target.value) : null)}
                  placeholder="$250,000"
                />
              </div>
            </>
          )}
          
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="rents_home" 
              checked={data.rents_home}
              onCheckedChange={(checked) => handleCheckboxChange("rents_home", checked as boolean)}
            />
            <Label htmlFor="rents_home" className="font-normal cursor-pointer">Rents home</Label>
          </div>
          
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="rents_apartment" 
              checked={data.rents_apartment}
              onCheckedChange={(checked) => handleCheckboxChange("rents_apartment", checked as boolean)}
            />
            <Label htmlFor="rents_apartment" className="font-normal cursor-pointer">Rents apartment</Label>
          </div>
          
          {(data.rents_home || data.rents_apartment) && (
            <div className="md:col-span-2">
              <Label htmlFor="apartment_address">Rental Address</Label>
              <Input
                id="apartment_address"
                value={data.apartment_address}
                onChange={(e) => onChange("apartment_address", e.target.value)}
                placeholder="Full address if known"
              />
            </div>
          )}
          
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="lives_out_of_state" 
              checked={data.lives_out_of_state}
              onCheckedChange={(checked) => handleCheckboxChange("lives_out_of_state", checked as boolean)}
            />
            <Label htmlFor="lives_out_of_state" className="font-normal cursor-pointer">Lives out of state</Label>
          </div>
          
          {data.lives_out_of_state && (
            <div>
              <Label htmlFor="out_of_state_location">Out of State Location</Label>
              <Input
                id="out_of_state_location"
                value={data.out_of_state_location}
                onChange={(e) => onChange("out_of_state_location", e.target.value)}
                placeholder="City, State"
              />
            </div>
          )}
        </div>
      </div>

      {/* Employment */}
      <div className="space-y-4">
        <h4 className="font-semibold text-sm text-primary">Employment Status</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="is_employed" 
              checked={data.is_employed}
              onCheckedChange={(checked) => handleCheckboxChange("is_employed", checked as boolean)}
            />
            <Label htmlFor="is_employed" className="font-normal cursor-pointer">Employed</Label>
          </div>
          
          {data.is_employed && (
            <>
              <div>
                <Label htmlFor="employer_name">Employer Name</Label>
                <Input
                  id="employer_name"
                  value={data.employer_name}
                  onChange={(e) => onChange("employer_name", e.target.value)}
                  placeholder="Company name"
                />
              </div>
              <div>
                <Label htmlFor="employer_occupation">Occupation/Position</Label>
                <Input
                  id="employer_occupation"
                  value={data.employer_occupation}
                  onChange={(e) => onChange("employer_occupation", e.target.value)}
                  placeholder="Job title or role"
                />
              </div>
            </>
          )}
          
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="is_self_employed" 
              checked={data.is_self_employed}
              onCheckedChange={(checked) => handleCheckboxChange("is_self_employed", checked as boolean)}
            />
            <Label htmlFor="is_self_employed" className="font-normal cursor-pointer">Self-employed</Label>
          </div>
          
          {data.is_self_employed && (
            <div>
              <Label htmlFor="self_employed_occupation">Self-Employment Details</Label>
              <Input
                id="self_employed_occupation"
                value={data.self_employed_occupation}
                onChange={(e) => onChange("self_employed_occupation", e.target.value)}
                placeholder="Type of business or occupation"
              />
            </div>
          )}
          
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="is_unemployed" 
              checked={data.is_unemployed}
              onCheckedChange={(checked) => handleCheckboxChange("is_unemployed", checked as boolean)}
            />
            <Label htmlFor="is_unemployed" className="font-normal cursor-pointer">Unemployed</Label>
          </div>
          
          {data.is_unemployed && (
            <div>
              <Label htmlFor="last_known_employer">Last Known Employer</Label>
              <Input
                id="last_known_employer"
                value={data.last_known_employer}
                onChange={(e) => onChange("last_known_employer", e.target.value)}
                placeholder="Previous company if known"
              />
            </div>
          )}
        </div>
      </div>

      {/* Assets */}
      <div className="space-y-4">
        <h4 className="font-semibold text-sm text-primary">Known Assets</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="owns_car" 
              checked={data.owns_car}
              onCheckedChange={(checked) => handleCheckboxChange("owns_car", checked as boolean)}
            />
            <Label htmlFor="owns_car" className="font-normal cursor-pointer">Owns vehicle</Label>
          </div>
          
          {data.owns_car && (
            <>
              <div>
                <Label htmlFor="car_year">Vehicle Year</Label>
                <Input
                  id="car_year"
                  value={data.car_year}
                  onChange={(e) => onChange("car_year", e.target.value)}
                  placeholder="2020"
                />
              </div>
              <div>
                <Label htmlFor="car_make">Make</Label>
                <Input
                  id="car_make"
                  value={data.car_make}
                  onChange={(e) => onChange("car_make", e.target.value)}
                  placeholder="Toyota"
                />
              </div>
              <div>
                <Label htmlFor="car_model">Model</Label>
                <Input
                  id="car_model"
                  value={data.car_model}
                  onChange={(e) => onChange("car_model", e.target.value)}
                  placeholder="Camry"
                />
              </div>
            </>
          )}
          
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="owns_additional_cars" 
              checked={data.owns_additional_cars}
              onCheckedChange={(checked) => handleCheckboxChange("owns_additional_cars", checked as boolean)}
            />
            <Label htmlFor="owns_additional_cars" className="font-normal cursor-pointer">Owns additional vehicles</Label>
          </div>
          
          {data.owns_additional_cars && (
            <div className="md:col-span-2">
              <Label htmlFor="additional_cars_description">Additional Vehicles Description</Label>
              <Textarea
                id="additional_cars_description"
                value={data.additional_cars_description}
                onChange={(e) => onChange("additional_cars_description", e.target.value)}
                placeholder="Describe other vehicles if known"
              />
            </div>
          )}
          
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="owns_boat" 
              checked={data.owns_boat}
              onCheckedChange={(checked) => handleCheckboxChange("owns_boat", checked as boolean)}
            />
            <Label htmlFor="owns_boat" className="font-normal cursor-pointer">Owns boat</Label>
          </div>
          
          {data.owns_boat && (
            <div>
              <Label htmlFor="boat_description">Boat Description</Label>
              <Input
                id="boat_description"
                value={data.boat_description}
                onChange={(e) => onChange("boat_description", e.target.value)}
                placeholder="Type, size, location if known"
              />
            </div>
          )}
          
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="owns_real_estate" 
              checked={data.owns_real_estate}
              onCheckedChange={(checked) => handleCheckboxChange("owns_real_estate", checked as boolean)}
            />
            <Label htmlFor="owns_real_estate" className="font-normal cursor-pointer">Owns real estate</Label>
          </div>
          
          {data.owns_real_estate && (
            <div className="md:col-span-2">
              <Label htmlFor="real_estate_description">Real Estate Description</Label>
              <Textarea
                id="real_estate_description"
                value={data.real_estate_description}
                onChange={(e) => onChange("real_estate_description", e.target.value)}
                placeholder="Address, type, estimated value if known"
              />
            </div>
          )}
          
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="owns_rental_property" 
              checked={data.owns_rental_property}
              onCheckedChange={(checked) => handleCheckboxChange("owns_rental_property", checked as boolean)}
            />
            <Label htmlFor="owns_rental_property" className="font-normal cursor-pointer">Owns rental property</Label>
          </div>
          
          {data.owns_rental_property && (
            <>
              <div>
                <Label htmlFor="rental_address">Rental Property Address</Label>
                <Input
                  id="rental_address"
                  value={data.rental_address}
                  onChange={(e) => onChange("rental_address", e.target.value)}
                  placeholder="Full address if known"
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="rental_property_description">Rental Property Details</Label>
                <Textarea
                  id="rental_property_description"
                  value={data.rental_property_description}
                  onChange={(e) => onChange("rental_property_description", e.target.value)}
                  placeholder="Number of units, estimated value, etc."
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Business & Legal */}
      <div className="space-y-4">
        <h4 className="font-semibold text-sm text-primary">Business & Legal Status</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="is_business_partner" 
              checked={data.is_business_partner}
              onCheckedChange={(checked) => handleCheckboxChange("is_business_partner", checked as boolean)}
            />
            <Label htmlFor="is_business_partner" className="font-normal cursor-pointer">Business partner/co-owner</Label>
          </div>
          
          {data.is_business_partner && (
            <div className="md:col-span-2">
              <Label htmlFor="business_partner_description">Business Partnership Details</Label>
              <Textarea
                id="business_partner_description"
                value={data.business_partner_description}
                onChange={(e) => onChange("business_partner_description", e.target.value)}
                placeholder="Business name, partners, ownership percentage if known"
              />
            </div>
          )}
          
          <div>
            <Label htmlFor="doing_business_as">Doing Business As (DBA)</Label>
            <Input
              id="doing_business_as"
              value={data.doing_business_as}
              onChange={(e) => onChange("doing_business_as", e.target.value)}
              placeholder="Business names if applicable"
            />
          </div>
          
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="is_incorporated" 
              checked={data.is_incorporated}
              onCheckedChange={(checked) => handleCheckboxChange("is_incorporated", checked as boolean)}
            />
            <Label htmlFor="is_incorporated" className="font-normal cursor-pointer">Incorporated</Label>
          </div>
          
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="has_written_check" 
              checked={data.has_written_check}
              onCheckedChange={(checked) => handleCheckboxChange("has_written_check", checked as boolean)}
            />
            <Label htmlFor="has_written_check" className="font-normal cursor-pointer">Has written checks to you</Label>
          </div>
          
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="has_judgments_against_others" 
              checked={data.has_judgments_against_others}
              onCheckedChange={(checked) => handleCheckboxChange("has_judgments_against_others", checked as boolean)}
            />
            <Label htmlFor="has_judgments_against_others" className="font-normal cursor-pointer">Has judgments against others</Label>
          </div>
          
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="is_fugitive" 
              checked={data.is_fugitive}
              onCheckedChange={(checked) => handleCheckboxChange("is_fugitive", checked as boolean)}
            />
            <Label htmlFor="is_fugitive" className="font-normal cursor-pointer">Fugitive from justice</Label>
          </div>
        </div>
      </div>

      {/* Bankruptcy & Prior Enforcement */}
      <div className="space-y-4">
        <h4 className="font-semibold text-sm text-primary">Bankruptcy & Prior Enforcement</h4>
        <div className="grid grid-cols-1 gap-4">
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="has_filed_bankruptcy" 
              checked={data.has_filed_bankruptcy}
              onCheckedChange={(checked) => handleCheckboxChange("has_filed_bankruptcy", checked as boolean)}
            />
            <Label htmlFor="has_filed_bankruptcy" className="font-normal cursor-pointer">Has filed bankruptcy before</Label>
          </div>
          
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="intends_to_file_bankruptcy" 
              checked={data.intends_to_file_bankruptcy}
              onCheckedChange={(checked) => handleCheckboxChange("intends_to_file_bankruptcy", checked as boolean)}
            />
            <Label htmlFor="intends_to_file_bankruptcy" className="font-normal cursor-pointer">Intends to file bankruptcy</Label>
          </div>
          
          <div>
            <Label htmlFor="prior_liens_description">Prior Liens (if known)</Label>
            <Textarea
              id="prior_liens_description"
              value={data.prior_liens_description}
              onChange={(e) => onChange("prior_liens_description", e.target.value)}
              placeholder="Any known liens on property or assets"
            />
          </div>
          
          <div>
            <Label htmlFor="prior_garnishments_description">Prior Garnishments (if known)</Label>
            <Textarea
              id="prior_garnishments_description"
              value={data.prior_garnishments_description}
              onChange={(e) => onChange("prior_garnishments_description", e.target.value)}
              placeholder="Any known wage garnishments or previous enforcement attempts"
            />
          </div>
        </div>
      </div>

      {/* Additional Notes */}
      <div>
        <Label htmlFor="additional_notes">Additional Notes</Label>
        <Textarea
          id="additional_notes"
          value={data.additional_notes}
          onChange={(e) => onChange("additional_notes", e.target.value)}
          placeholder="Any other relevant information about the debtor that might help us locate assets..."
          rows={4}
        />
      </div>
    </CardContent>
  );

  // If not collapsible, render directly without the collapsible wrapper
  if (!collapsible) {
    return (
      <Card className="border-primary/20">
        <CardHeader>
          <CardTitle className="text-lg">📋 Debtor Profile Worksheet</CardTitle>
          <CardDescription>
            <span className="text-primary font-medium">Please fill this out to the best of your knowledge.</span>{" "}
            The more information you provide, the faster we can locate assets and recover your judgment.
          </CardDescription>
        </CardHeader>
        {content}
      </Card>
    );
  }

  // Collapsible version
  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card className="border-primary/20">
        <CardHeader>
          <CollapsibleTrigger className="flex items-center justify-between w-full hover:opacity-80 transition-opacity">
            <div className="text-left">
              <CardTitle className="text-lg">📋 Debtor Profile Worksheet</CardTitle>
              <CardDescription>
                <span className="text-primary font-medium">Please fill this out to the best of your knowledge.</span>{" "}
                The more information you provide, the faster we can locate assets and recover your judgment.
              </CardDescription>
            </div>
            {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </CollapsibleTrigger>
        </CardHeader>
        
        <CollapsibleContent>
          {content}
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
