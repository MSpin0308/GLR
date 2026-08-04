import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { User, ChevronDown, Home, Briefcase, Car, Building, MapPin, Heart, FileText, DollarSign, Share2, Scale, Clock, Check, Circle, Plus, Pencil } from "lucide-react";
import { useState } from "react";
import { SSNDisplay } from "@/components/ui/ssn-input";

interface CreditorSubmittedInfoCardProps {
  caseData: any;
  onEnrichClick: (section?: string) => void;
  canEnrich: boolean;
  title?: string;
  description?: string;
}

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

function SectionHeader({ icon: Icon, title, open, onToggle, filledCount, totalCount, onAddClick, canAdd }: { 
  icon: any; 
  title: string; 
  open: boolean; 
  onToggle: () => void;
  filledCount?: number;
  totalCount?: number;
  onAddClick?: () => void;
  canAdd?: boolean;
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
      {canAdd && hasEmptyFields && (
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

function countFilled(...values: any[]): number {
  return values.filter(v => v !== null && v !== undefined && v !== "" && v !== false).length;
}

// Map display sections to dialog tabs
const SECTION_TO_TAB: Record<string, string> = {
  recency: 'other',
  identity: 'identity',
  contact: 'identity',
  address: 'address',
  employment: 'employment',
  business: 'other',
  vehicles: 'financial',
  financial: 'financial',
  social: 'other',
  relationships: 'relationships',
  behavioral: 'other',
  legal: 'other',
};

export function CreditorSubmittedInfoCard({ caseData, onEnrichClick, canEnrich, title, description }: CreditorSubmittedInfoCardProps) {
  const [sectionsOpen, setSectionsOpen] = useState({
    recency: true,
    identity: true,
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

  const handleEnrichClick = (section?: string) => {
    const tab = section ? SECTION_TO_TAB[section] || section : undefined;
    onEnrichClick(tab);
  };

  const previousAddresses = caseData.previous_addresses || [];
  const businessOfficers = caseData.debtor_business_officers || [];

  // Calculate overall completeness
  const totalFields = 85;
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
    <Card className="border-l-4 border-l-primary">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {title || "Your Submitted Information"}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {completenessPercent}% Complete
            </Badge>
            {canEnrich && (
              <Button 
                variant="default" 
                size="sm"
                onClick={() => handleEnrichClick()}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Information
              </Button>
            )}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {description || (canEnrich ? "You can add more details to help with collection." : "Case is closed for updates.")}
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
            filledCount={countFilled(caseData.address_last_verified_date, caseData.employment_last_verified_date, caseData.info_source)}
            totalCount={4}
            onAddClick={() => handleEnrichClick('recency')}
            canAdd={canEnrich}
          />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <FieldDisplay label="Address Last Verified" value={caseData.address_last_verified_date ? new Date(caseData.address_last_verified_date).toLocaleDateString() : null} />
              <FieldDisplay label="Employment Last Verified" value={caseData.employment_last_verified_date ? new Date(caseData.employment_last_verified_date).toLocaleDateString() : null} />
              <FieldDisplay label="Information Source" value={caseData.info_source?.replace(/_/g, ' ')} className="capitalize" />
              <FieldDisplay label="Information Age" value={caseData.information_age_estimate?.replace(/_/g, ' ')} className="capitalize" />
            </div>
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
            onAddClick={() => handleEnrichClick('identity')}
            canAdd={canEnrich}
          />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
              <FieldDisplay label="First Name" value={caseData.debtor_first_name} />
              <FieldDisplay label="Middle Name" value={caseData.debtor_middle_name} />
              <FieldDisplay label="Last Name" value={caseData.debtor_last_name} />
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
          </CollapsibleContent>
        </Collapsible>

        {/* Contact Section */}
        <Collapsible open={sectionsOpen.contact}>
          <SectionHeader 
            icon={User} 
            title="Contact Information" 
            open={sectionsOpen.contact} 
            onToggle={() => toggleSection('contact')}
            filledCount={countFilled(caseData.debtor_email, caseData.debtor_phone)}
            totalCount={2}
            onAddClick={() => handleEnrichClick('contact')}
            canAdd={canEnrich}
          />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <FieldDisplay label="Email" value={caseData.debtor_email} />
              <FieldDisplay label="Phone" value={caseData.debtor_phone} />
            </div>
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
            onAddClick={() => handleEnrichClick('address')}
            canAdd={canEnrich}
          />
          <CollapsibleContent className="pt-3">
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
            onAddClick={() => handleEnrichClick('employment')}
            canAdd={canEnrich}
          />
          <CollapsibleContent className="pt-3">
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
            </div>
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
            onAddClick={() => handleEnrichClick('business')}
            canAdd={canEnrich}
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
            filledCount={countFilled(caseData.vehicle_description, caseData.vehicle_color, caseData.vehicle_license_plate, caseData.recreational_vehicles, caseData.commercial_vehicles)}
            totalCount={6}
            onAddClick={() => handleEnrichClick('vehicles')}
            canAdd={canEnrich}
          />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <FieldDisplay label="Vehicle Description" value={caseData.vehicle_description} />
              <FieldDisplay label="Vehicle Color" value={caseData.vehicle_color} />
              <FieldDisplay label="License Plate" value={caseData.vehicle_license_plate} />
              <FieldDisplay label="Drives for Work" value={caseData.drives_for_work} />
              <FieldDisplay label="Recreational Vehicles" value={caseData.recreational_vehicles} />
              <FieldDisplay label="Commercial Vehicles" value={caseData.commercial_vehicles} />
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
            filledCount={countFilled(caseData.known_bank_name, caseData.direct_deposit_bank, caseData.bounced_check_bank, caseData.payment_app_usernames)}
            totalCount={4}
            onAddClick={() => handleEnrichClick('financial')}
            canAdd={canEnrich}
          />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <FieldDisplay label="Known Bank" value={caseData.known_bank_name} />
              <FieldDisplay label="Direct Deposit Bank" value={caseData.direct_deposit_bank} />
              <FieldDisplay label="Bounced Check Bank" value={caseData.bounced_check_bank} />
              <FieldDisplay label="Payment App Usernames" value={caseData.payment_app_usernames} />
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
            onAddClick={() => handleEnrichClick('social')}
            canAdd={canEnrich}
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
            filledCount={countFilled(caseData.debtor_marital_status, caseData.debtor_spouse_name, caseData.debtor_ex_spouse_name, caseData.debtor_parents_names, caseData.debtor_adult_children)}
            totalCount={9}
            onAddClick={() => handleEnrichClick('relationships')}
            canAdd={canEnrich}
          />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <FieldDisplay label="Marital Status" value={caseData.debtor_marital_status?.replace(/_/g, ' ')} className="capitalize" />
              <FieldDisplay label="Spouse Name" value={caseData.debtor_spouse_name} />
              <FieldDisplay label="Ex-Spouse Name" value={caseData.debtor_ex_spouse_name} />
              <FieldDisplay label="Parents Names" value={caseData.debtor_parents_names} />
              <FieldDisplay label="Adult Children" value={caseData.debtor_adult_children} />
              <FieldDisplay label="Roommates" value={caseData.debtor_roommates} />
              <FieldDisplay label="Loan Cosigners" value={caseData.loan_cosigners} />
              <FieldDisplay label="Property Co-owners" value={caseData.property_coowners} />
              <FieldDisplay label="Known Associates" value={caseData.debtor_known_associates} />
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Behavioral Section */}
        <Collapsible open={sectionsOpen.behavioral}>
          <SectionHeader 
            icon={MapPin} 
            title="Behavioral/Habits" 
            open={sectionsOpen.behavioral} 
            onToggle={() => toggleSection('behavioral')}
            filledCount={countFilled(caseData.known_hobbies, caseData.favorite_locations, caseData.gym_memberships, caseData.organizations_churches)}
            totalCount={6}
            onAddClick={() => handleEnrichClick('behavioral')}
            canAdd={canEnrich}
          />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <FieldDisplay label="Hobbies/Interests" value={caseData.known_hobbies} />
              <FieldDisplay label="Favorite Locations" value={caseData.favorite_locations} />
              <FieldDisplay label="Gym Memberships" value={caseData.gym_memberships} />
              <FieldDisplay label="Organizations/Churches" value={caseData.organizations_churches} />
              <FieldDisplay label="Children's Schools" value={caseData.children_schools} />
              <FieldDisplay label="Travel Patterns" value={caseData.known_travel_patterns} />
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Legal Section */}
        <Collapsible open={sectionsOpen.legal}>
          <SectionHeader 
            icon={Scale} 
            title="Legal History" 
            open={sectionsOpen.legal} 
            onToggle={() => toggleSection('legal')}
            filledCount={countFilled(caseData.has_bankruptcy_filing, caseData.bankruptcy_chapter, caseData.debtor_appeared_in_court, caseData.is_military_service_member)}
            totalCount={7}
            onAddClick={() => handleEnrichClick('legal')}
            canAdd={canEnrich}
          />
          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <FieldDisplay label="Has Bankruptcy" value={caseData.has_bankruptcy_filing} />
              <FieldDisplay label="Bankruptcy Chapter" value={caseData.bankruptcy_chapter} />
              <FieldDisplay label="Bankruptcy Case #" value={caseData.bankruptcy_case_number} />
              <FieldDisplay label="Appeared in Court" value={caseData.debtor_appeared_in_court} />
              <FieldDisplay label="Military Service" value={caseData.is_military_service_member} />
              <FieldDisplay label="Military Branch" value={caseData.military_branch} />
              <FieldDisplay label="Receives Govt Benefits" value={caseData.receives_government_benefits} />
            </div>
          </CollapsibleContent>
        </Collapsible>

      </CardContent>
    </Card>
  );
}
