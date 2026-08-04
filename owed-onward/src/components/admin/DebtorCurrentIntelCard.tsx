import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { 
  User, Edit2, Building2, MapPin, Landmark, Home, Car, Heart,
  ChevronDown, Plus, RefreshCw, Eye, EyeOff, X, Check, Circle,
  Phone, Briefcase, Building, DollarSign, Share2, Activity, Scale,
  Clock, ArrowUpCircle, CheckCircle2
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { IntelligenceEntryCard } from "./intelligence/IntelligenceEntryCard";
import { AddIntelligenceDialog } from "./intelligence/AddIntelligenceDialog";
import { SSNDisplay } from "@/components/ui/ssn-input";
import { AssetEntryCard } from "./intelligence/AssetEntryCard";
import { DebtorIdentityCard } from "./DebtorIdentityCard";

interface DebtorCurrentIntelCardProps {
  caseId: string;
  caseData: any;
  onUpdate: () => void;
  onEditBasicInfo?: () => void;
}

type LeadType = "employment" | "address" | "bank" | "living_situation" | "social_profile" | "family" | "vehicle" | "property" | "legal_history" | "business" | "identity" | "contact";

// Field display component matching DebtorSubmittedIdentityCard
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
          {isFilled ? displayValue : "Not discovered"}
        </p>
      </div>
    </div>
  );
}

// Section header with lead count and add button
function IntelSectionHeader({ 
  icon: Icon, 
  title, 
  open, 
  onToggle, 
  leadCount = 0,
  onAdd 
}: { 
  icon: any; 
  title: string; 
  open: boolean; 
  onToggle: () => void;
  leadCount?: number;
  onAdd?: () => void;
}) {
  return (
    <div className="flex items-center gap-2 w-full py-2 px-3 bg-muted/50 rounded-md">
      <CollapsibleTrigger 
        onClick={onToggle}
        className="flex items-center gap-2 flex-1 hover:bg-muted/80 rounded transition-colors"
      >
        <Icon className="h-4 w-4 text-green-600" />
        <span className="font-medium text-sm">{title}</span>
        {leadCount > 0 && (
          <Badge variant="default" className="text-xs ml-auto mr-2 bg-green-600">
            {leadCount} leads
          </Badge>
        )}
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </CollapsibleTrigger>
      {onAdd && (
        <Button 
          variant="ghost" 
          size="sm" 
          className="h-6 px-2 text-xs text-green-600 hover:text-green-700"
          onClick={(e) => {
            e.stopPropagation();
            onAdd();
          }}
        >
          <Plus className="h-3 w-3 mr-1" />
          Add
        </Button>
      )}
    </div>
  );
}

export function DebtorCurrentIntelCard({ 
  caseId, 
  caseData, 
  onUpdate,
  onEditBasicInfo 
}: DebtorCurrentIntelCardProps) {
  const queryClient = useQueryClient();
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addDialogType, setAddDialogType] = useState<LeadType>("employment");
  const [showBasicInfoEdit, setShowBasicInfoEdit] = useState(false);
  const [expandedLeads, setExpandedLeads] = useState<Record<string, boolean>>({});

  // Section open states - all collapsed by default
  const [sectionsOpen, setSectionsOpen] = useState({
    identity: true, // Show identity by default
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
    assets: false,
  });

  const toggleSection = (section: keyof typeof sectionsOpen) => {
    setSectionsOpen(prev => ({ ...prev, [section]: !prev[section] }));
  };

  // Fetch intelligence leads
  const { data: leads = [], isLoading: leadsLoading } = useQuery({
    queryKey: ["intelligence-leads", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_intelligence_leads")
        .select("*")
        .eq("case_id", caseId)
        .order("confidence_score", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  // Fetch assets
  const { data: assets = [], isLoading: assetsLoading } = useQuery({
    queryKey: ["debtor-assets", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_assets")
        .select("*")
        .eq("case_id", caseId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  // Group leads by type
  const groupedLeads = leads.reduce((acc, lead) => {
    const type = lead.lead_type as string;
    if (!acc[type]) acc[type] = [];
    acc[type].push(lead);
    return acc;
  }, {} as Record<string, typeof leads>);

  const handleAddClick = (type: LeadType) => {
    setAddDialogType(type);
    setAddDialogOpen(true);
  };

  const handleVerify = async (leadId: string) => {
    try {
      const { error } = await supabase
        .from("debtor_intelligence_leads")
        .update({ status: "verified" })
        .eq("id", leadId);
      if (error) throw error;
      toast.success("Lead verified");
      queryClient.invalidateQueries({ queryKey: ["intelligence-leads", caseId] });
    } catch (error: any) {
      toast.error(error.message || "Failed to verify");
    }
  };

  const handleReject = async (leadId: string) => {
    try {
      const { error } = await supabase
        .from("debtor_intelligence_leads")
        .update({ status: "rejected" })
        .eq("id", leadId);
      if (error) throw error;
      toast.success("Lead rejected");
      queryClient.invalidateQueries({ queryKey: ["intelligence-leads", caseId] });
    } catch (error: any) {
      toast.error(error.message || "Failed to reject");
    }
  };

  const handleDelete = async (leadId: string) => {
    try {
      const { error } = await supabase
        .from("debtor_intelligence_leads")
        .delete()
        .eq("id", leadId);
      if (error) throw error;
      toast.success("Lead deleted");
      queryClient.invalidateQueries({ queryKey: ["intelligence-leads", caseId] });
    } catch (error: any) {
      toast.error(error.message || "Failed to delete");
    }
  };

  const handleDeleteAsset = async (assetId: string) => {
    try {
      const { error } = await supabase
        .from("debtor_assets")
        .delete()
        .eq("id", assetId);
      if (error) throw error;
      toast.success("Asset deleted");
      queryClient.invalidateQueries({ queryKey: ["debtor-assets", caseId] });
    } catch (error: any) {
      toast.error(error.message || "Failed to delete");
    }
  };

  // Update case from verified lead
  const handleUpdateFromLead = async (entry: any) => {
    try {
      const leadData = entry.data || {};
      const updates: Record<string, any> = {};

      switch (entry.lead_type) {
        case 'employment':
          if (leadData.employer_name) updates.employer_name = leadData.employer_name;
          if (leadData.address) updates.employer_address = leadData.address;
          if (leadData.phone) updates.employer_phone = leadData.phone;
          if (leadData.industry) updates.debtor_industry = leadData.industry;
          break;
        case 'address':
          if (leadData.address) updates.debtor_address_line1 = leadData.address;
          if (leadData.city) updates.debtor_city = leadData.city;
          if (leadData.state) updates.debtor_state = leadData.state;
          if (leadData.zip) updates.debtor_zip_code = leadData.zip;
          if (leadData.county) updates.debtor_county = leadData.county;
          break;
        case 'bank':
          if (leadData.bank_name) updates.known_bank_name = leadData.bank_name;
          if (leadData.direct_deposit) updates.direct_deposit_bank = leadData.bank_name;
          break;
        case 'social_profile':
          if (leadData.platform === 'facebook' && leadData.url) updates.debtor_facebook_url = leadData.url;
          if (leadData.platform === 'linkedin' && leadData.url) updates.debtor_linkedin_url = leadData.url;
          if (leadData.platform === 'instagram' && leadData.handle) updates.debtor_instagram_handle = leadData.handle;
          break;
        case 'family':
          if (leadData.spouse_name) updates.debtor_spouse_name = leadData.spouse_name;
          if (leadData.marital_status) updates.debtor_marital_status = leadData.marital_status;
          break;
        case 'vehicle':
          if (leadData.description) updates.vehicle_description = leadData.description;
          if (leadData.license_plate) updates.vehicle_license_plate = leadData.license_plate;
          if (leadData.color) updates.vehicle_color = leadData.color;
          if (leadData.make) updates.vehicle_make = leadData.make;
          if (leadData.model) updates.vehicle_model = leadData.model;
          if (leadData.year) updates.vehicle_year = leadData.year;
          if (leadData.vin) updates.vehicle_vin = leadData.vin;
          break;
        case 'business':
          if (leadData.business_name) updates.debtor_business_name = leadData.business_name;
          if (leadData.business_type) updates.debtor_business_type = leadData.business_type;
          if (leadData.ein) updates.debtor_business_ein = leadData.ein;
          if (leadData.website) updates.debtor_business_website = leadData.website;
          break;
        case 'identity':
          // For identity leads, we append to aliases array or update DL
          if (leadData.name && leadData.name_type === 'alias') {
            const currentAliases = caseData.debtor_aliases || [];
            if (!currentAliases.includes(leadData.name)) {
              updates.debtor_aliases = [...currentAliases, leadData.name];
            }
          }
          if (leadData.name && leadData.name_type === 'former_name') {
            updates.debtor_former_names = caseData.debtor_former_names 
              ? `${caseData.debtor_former_names}, ${leadData.name}` 
              : leadData.name;
          }
          if (leadData.name && leadData.name_type === 'maiden_name') {
            updates.debtor_maiden_name = leadData.name;
          }
          if (leadData.name && leadData.name_type === 'nickname') {
            updates.debtor_nicknames = caseData.debtor_nicknames 
              ? `${caseData.debtor_nicknames}, ${leadData.name}` 
              : leadData.name;
          }
          if (leadData.dl_number) updates.debtor_dl_number = leadData.dl_number;
          if (leadData.dl_state) updates.debtor_dl_state = leadData.dl_state;
          break;
        case 'contact':
          if (leadData.email) updates.debtor_email = leadData.email;
          if (leadData.phone) updates.debtor_phone = leadData.phone;
          break;
      }

      if (Object.keys(updates).length === 0) {
        toast.info("No fields to update from this lead");
        return;
      }

      const { error } = await supabase
        .from("cases")
        .update(updates)
        .eq("id", caseId);

      if (error) throw error;

      // Log activity
      await supabase.from('case_activities').insert({
        case_id: caseId,
        activity_type: 'intel_update',
        description: `Updated case fields from ${entry.lead_type} lead`,
        internal_only: true,
      });

      toast.success(`Updated case from ${entry.lead_type} lead`);
      onUpdate();
    } catch (error: any) {
      console.error('Update from lead error:', error);
      toast.error(error.message || "Failed to update from lead");
    }
  };

  const handlePromoteToAsset = async (entry: any) => {
    try {
      const leadData = entry.data || {};
      let assetType = 'other';
      let description = '';
      let employerName = null;
      let employerAddress = null;
      let propertyAddress = null;
      let bankName = null;
      let accountType = null;
      
      switch (entry.lead_type) {
        case 'employment':
          assetType = 'employment';
          description = leadData.employer_name || 'Employment';
          employerName = leadData.employer_name;
          employerAddress = leadData.address;
          break;
        case 'address':
        case 'property':
          assetType = 'real_property';
          description = leadData.address || 'Real Property';
          propertyAddress = leadData.address;
          break;
        case 'bank':
          assetType = 'bank_account';
          description = leadData.bank_name || 'Bank Account';
          bankName = leadData.bank_name;
          accountType = leadData.account_type;
          break;
        case 'vehicle':
          assetType = 'vehicle';
          description = leadData.description || `${leadData.year || ''} ${leadData.make || ''} ${leadData.model || ''}`.trim() || 'Vehicle';
          break;
        default:
          description = JSON.stringify(leadData).slice(0, 100);
      }

      const { error } = await supabase
        .from("debtor_assets")
        .insert({
          case_id: caseId,
          asset_type: assetType,
          description,
          employer_name: employerName,
          employer_address: employerAddress,
          property_address: propertyAddress,
          bank_name: bankName,
          account_type: accountType,
          verified: true,
          verified_at: new Date().toISOString(),
          metadata: {
            promoted_from_lead_id: entry.id,
            original_source: entry.source,
            original_confidence: entry.confidence_score,
          },
        });

      if (error) throw error;
      
      toast.success(`Promoted ${entry.lead_type} to asset`);
      queryClient.invalidateQueries({ queryKey: ["debtor-assets", caseId] });
      
      await supabase.from('case_activities').insert({
        case_id: caseId,
        activity_type: 'asset_added',
        description: `Promoted ${entry.lead_type} lead to asset: ${description}`,
        internal_only: false,
      });
    } catch (error: any) {
      console.error('Promote to asset error:', error);
      toast.error(error.message || "Failed to promote to asset");
    }
  };

  const toggleLeadsExpanded = (section: string) => {
    setExpandedLeads(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["intelligence-leads", caseId] });
    queryClient.invalidateQueries({ queryKey: ["debtor-assets", caseId] });
    onUpdate();
  };

  // Render leads for a section
  const renderLeadsSection = (leadType: string, sectionLeads: any[]) => {
    if (sectionLeads.length === 0) return null;

    const isExpanded = expandedLeads[leadType];
    const displayLeads = isExpanded ? sectionLeads : sectionLeads.slice(0, 2);

    return (
      <div className="mt-3 border-t pt-3">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-medium text-green-600 flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3" />
            Intelligence Leads ({sectionLeads.length})
          </p>
          {sectionLeads.length > 2 && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-5 px-2 text-xs"
              onClick={() => toggleLeadsExpanded(leadType)}
            >
              {isExpanded ? <EyeOff className="h-3 w-3 mr-1" /> : <Eye className="h-3 w-3 mr-1" />}
              {isExpanded ? "Show less" : `Show all ${sectionLeads.length}`}
            </Button>
          )}
        </div>
        <div className="space-y-2">
          {displayLeads.map(entry => (
            <IntelligenceEntryCard
              key={entry.id}
              entry={entry}
              isCurrent={entry.status === "verified"}
              onVerify={entry.status === "pending" ? () => handleVerify(entry.id) : undefined}
              onReject={entry.status === "pending" ? () => handleReject(entry.id) : undefined}
              onDelete={() => handleDelete(entry.id)}
              onPromoteToAsset={() => handlePromoteToAsset(entry)}
              onSetCurrent={entry.status === "verified" ? () => handleUpdateFromLead(entry) : undefined}
            />
          ))}
        </div>
      </div>
    );
  };

  const knownAssociates = caseData.known_associates || {};

  return (
    <>
      <Card className="border-l-4 border-l-green-500">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <User className="h-5 w-5 text-green-600" />
              Debtor Current Intel
              <Badge variant="outline" className="ml-2 text-xs border-green-500 text-green-600">
                {leads.length} leads
              </Badge>
            </CardTitle>
            <div className="flex gap-2">
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => {
                  queryClient.invalidateQueries({ queryKey: ["intelligence-leads", caseId] });
                  queryClient.invalidateQueries({ queryKey: ["debtor-assets", caseId] });
                }}
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setShowBasicInfoEdit(!showBasicInfoEdit)}
              >
                {showBasicInfoEdit ? <X className="h-4 w-4 mr-1" /> : <Edit2 className="h-4 w-4 mr-1" />}
                {showBasicInfoEdit ? "Close" : "Edit All"}
              </Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Current verified intelligence - updated from AI research and manual verification
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Basic Info Edit Mode */}
          {showBasicInfoEdit && (
            <div className="border rounded-lg p-4 bg-muted/30">
              <DebtorIdentityCard 
                caseData={caseData} 
                onUpdate={() => {
                  setShowBasicInfoEdit(false);
                  onUpdate();
                }} 
              />
            </div>
          )}

          {!showBasicInfoEdit && (
            <>
              {/* Identity Section */}
              <Collapsible open={sectionsOpen.identity}>
                <IntelSectionHeader 
                  icon={User} 
                  title="Personal Identifiers" 
                  open={sectionsOpen.identity} 
                  onToggle={() => toggleSection('identity')}
                  leadCount={(groupedLeads.identity || []).length}
                  onAdd={() => handleAddClick('identity')}
                />
                <CollapsibleContent className="pt-3">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                    <FieldDisplay label="First Name" value={caseData.debtor_first_name} />
                    <FieldDisplay label="Middle Name" value={caseData.debtor_middle_name} />
                    <FieldDisplay label="Last Name" value={caseData.debtor_last_name} />
                    <FieldDisplay label="DOB" value={caseData.debtor_dob ? new Date(caseData.debtor_dob).toLocaleDateString() : null} />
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
                              <span className="text-muted-foreground italic">Not discovered</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    <FieldDisplay label="Driver License" value={caseData.debtor_dl_number ? `${caseData.debtor_dl_number} (${caseData.debtor_dl_state || '?'})` : null} />
                    <FieldDisplay label="Gender" value={caseData.debtor_gender} className="capitalize" />
                    <FieldDisplay label="Aliases" value={caseData.debtor_aliases?.join(', ')} />
                    <FieldDisplay label="Former Names" value={caseData.debtor_former_names} />
                    <FieldDisplay label="Nicknames" value={caseData.debtor_nicknames} />
                    <FieldDisplay label="Maiden Name" value={caseData.debtor_maiden_name} />
                  </div>
                  {renderLeadsSection('identity', groupedLeads.identity || [])}
                </CollapsibleContent>
              </Collapsible>

              {/* Contact Section */}
              <Collapsible open={sectionsOpen.contact}>
                <IntelSectionHeader 
                  icon={Phone} 
                  title="Contact Information" 
                  open={sectionsOpen.contact} 
                  onToggle={() => toggleSection('contact')}
                  leadCount={(groupedLeads.contact || []).length}
                  onAdd={() => handleAddClick('contact')}
                />
                <CollapsibleContent className="pt-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                    <FieldDisplay label="Email" value={caseData.debtor_email} />
                    <FieldDisplay label="Phone" value={caseData.debtor_phone} />
                    <FieldDisplay label="Business Phone" value={caseData.debtor_business_phone} />
                  </div>
                  {renderLeadsSection('contact', groupedLeads.contact || [])}
                </CollapsibleContent>
              </Collapsible>

              {/* Address Section */}
              <Collapsible open={sectionsOpen.address}>
                <IntelSectionHeader 
                  icon={MapPin} 
                  title="Address & Location" 
                  open={sectionsOpen.address} 
                  onToggle={() => toggleSection('address')}
                  leadCount={(groupedLeads.address || []).length}
                  onAdd={() => handleAddClick('address')}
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
                    <FieldDisplay label="Landlord Name" value={caseData.known_landlord_names} />
                  </div>
                  {renderLeadsSection('address', groupedLeads.address || [])}
                  {(groupedLeads.property || []).length > 0 && renderLeadsSection('property', groupedLeads.property || [])}
                </CollapsibleContent>
              </Collapsible>

              {/* Employment Section */}
              <Collapsible open={sectionsOpen.employment}>
                <IntelSectionHeader 
                  icon={Briefcase} 
                  title="Employment" 
                  open={sectionsOpen.employment} 
                  onToggle={() => toggleSection('employment')}
                  leadCount={(groupedLeads.employment || []).length}
                  onAdd={() => handleAddClick('employment')}
                />
                <CollapsibleContent className="pt-3">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <FieldDisplay label="Employer Name" value={caseData.employer_name} />
                    <FieldDisplay label="Employer Address" value={caseData.employer_address} />
                    <FieldDisplay label="Employer Phone" value={caseData.employer_phone} />
                    <FieldDisplay label="Industry" value={caseData.debtor_industry?.replace(/_/g, ' ')} className="capitalize" />
                    <FieldDisplay label="Certifications" value={caseData.debtor_certifications} />
                    <FieldDisplay label="Work Schedule" value={caseData.debtor_work_schedule} />
                    <FieldDisplay label="Is Gig Worker" value={caseData.is_gig_worker} />
                    <FieldDisplay label="Work Locations" value={caseData.debtor_work_locations} />
                  </div>
                  {renderLeadsSection('employment', groupedLeads.employment || [])}
                </CollapsibleContent>
              </Collapsible>

              {/* Business Section */}
              <Collapsible open={sectionsOpen.business}>
                <IntelSectionHeader 
                  icon={Building} 
                  title="Business/Corporate" 
                  open={sectionsOpen.business} 
                  onToggle={() => toggleSection('business')}
                  leadCount={(groupedLeads.business || []).length}
                  onAdd={() => handleAddClick('business')}
                />
                <CollapsibleContent className="pt-3">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <FieldDisplay label="Owns Business" value={caseData.debtor_owns_business} />
                    <FieldDisplay label="Business Name" value={caseData.debtor_business_name} />
                    <FieldDisplay label="Business Type" value={caseData.debtor_business_type?.replace(/_/g, ' ')} className="capitalize" />
                    <FieldDisplay label="Business EIN" value={caseData.debtor_business_ein} />
                    <FieldDisplay label="Business Phone" value={caseData.debtor_business_phone} />
                    <FieldDisplay label="Business Website" value={caseData.debtor_business_website} />
                    <FieldDisplay label="Registered Agent" value={caseData.debtor_registered_agent_name} />
                    <FieldDisplay label="Agent Address" value={caseData.debtor_registered_agent_address} />
                  </div>
                  {renderLeadsSection('business', groupedLeads.business || [])}
                </CollapsibleContent>
              </Collapsible>

              {/* Vehicles Section */}
              <Collapsible open={sectionsOpen.vehicles}>
                <IntelSectionHeader 
                  icon={Car} 
                  title="Vehicles" 
                  open={sectionsOpen.vehicles} 
                  onToggle={() => toggleSection('vehicles')}
                  leadCount={(groupedLeads.vehicle || []).length}
                  onAdd={() => handleAddClick('vehicle')}
                />
                <CollapsibleContent className="pt-3">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <FieldDisplay label="Vehicle Make" value={caseData.vehicle_make} />
                    <FieldDisplay label="Vehicle Model" value={caseData.vehicle_model} />
                    <FieldDisplay label="Vehicle Year" value={caseData.vehicle_year} />
                    <FieldDisplay label="Vehicle Color" value={caseData.vehicle_color} />
                    <FieldDisplay label="License Plate" value={caseData.vehicle_license_plate} />
                    <FieldDisplay label="VIN" value={caseData.vehicle_vin} />
                    <FieldDisplay label="Description" value={caseData.vehicle_description} className="col-span-2" />
                    <FieldDisplay label="Drives for Work" value={caseData.drives_for_work} />
                    <FieldDisplay label="Recreational Vehicles" value={caseData.recreational_vehicles} />
                    <FieldDisplay label="Commercial Vehicles" value={caseData.commercial_vehicles} />
                  </div>
                  {renderLeadsSection('vehicle', groupedLeads.vehicle || [])}
                </CollapsibleContent>
              </Collapsible>

              {/* Financial Section */}
              <Collapsible open={sectionsOpen.financial}>
                <IntelSectionHeader 
                  icon={DollarSign} 
                  title="Financial/Banking" 
                  open={sectionsOpen.financial} 
                  onToggle={() => toggleSection('financial')}
                  leadCount={(groupedLeads.bank || []).length}
                  onAdd={() => handleAddClick('bank')}
                />
                <CollapsibleContent className="pt-3">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <FieldDisplay label="Known Bank" value={caseData.known_bank_name} />
                    <FieldDisplay label="Direct Deposit Bank" value={caseData.direct_deposit_bank} />
                    <FieldDisplay label="Payment App Usernames" value={caseData.payment_app_usernames} />
                    <FieldDisplay label="Bounced Check Bank" value={caseData.bounced_check_bank} />
                    <FieldDisplay label="Receives Gov Benefits" value={caseData.receives_government_benefits} />
                  </div>
                  {renderLeadsSection('bank', groupedLeads.bank || [])}
                </CollapsibleContent>
              </Collapsible>

              {/* Social Media Section */}
              <Collapsible open={sectionsOpen.social}>
                <IntelSectionHeader 
                  icon={Share2} 
                  title="Social Media" 
                  open={sectionsOpen.social} 
                  onToggle={() => toggleSection('social')}
                  leadCount={(groupedLeads.social_profile || []).length}
                  onAdd={() => handleAddClick('social_profile')}
                />
                <CollapsibleContent className="pt-3">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <FieldDisplay label="Facebook" value={caseData.debtor_facebook_url} />
                    <FieldDisplay label="LinkedIn" value={caseData.debtor_linkedin_url} />
                    <FieldDisplay label="Instagram" value={caseData.debtor_instagram_handle} />
                    <FieldDisplay label="Other Social" value={caseData.debtor_other_social} />
                  </div>
                  {renderLeadsSection('social_profile', groupedLeads.social_profile || [])}
                </CollapsibleContent>
              </Collapsible>

              {/* Relationships Section */}
              <Collapsible open={sectionsOpen.relationships}>
                <IntelSectionHeader 
                  icon={Heart} 
                  title="Relationships" 
                  open={sectionsOpen.relationships} 
                  onToggle={() => toggleSection('relationships')}
                  leadCount={(groupedLeads.family || []).length}
                  onAdd={() => handleAddClick('family')}
                />
                <CollapsibleContent className="pt-3">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <FieldDisplay label="Marital Status" value={caseData.debtor_marital_status} className="capitalize" />
                    <FieldDisplay label="Spouse Name" value={caseData.debtor_spouse_name} />
                    <FieldDisplay label="Ex-Spouse Name" value={caseData.debtor_ex_spouse_name} />
                    <FieldDisplay label="Parents" value={caseData.debtor_parents_names} />
                    <FieldDisplay label="Adult Children" value={caseData.debtor_adult_children} />
                    <FieldDisplay label="Roommates" value={caseData.debtor_roommates} />
                    <FieldDisplay label="Known Associates" value={caseData.debtor_known_associates} />
                    <FieldDisplay label="Property Co-Owners" value={caseData.property_coowners} />
                    <FieldDisplay label="Loan Cosigners" value={caseData.loan_cosigners} />
                  </div>
                  {renderLeadsSection('family', groupedLeads.family || [])}
                </CollapsibleContent>
              </Collapsible>

              {/* Behavioral Section */}
              <Collapsible open={sectionsOpen.behavioral}>
                <IntelSectionHeader 
                  icon={Activity} 
                  title="Behavioral/Habits" 
                  open={sectionsOpen.behavioral} 
                  onToggle={() => toggleSection('behavioral')}
                  leadCount={(groupedLeads.living_situation || []).length}
                  onAdd={() => handleAddClick('living_situation')}
                />
                <CollapsibleContent className="pt-3">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <FieldDisplay label="Known Hobbies" value={caseData.known_hobbies} />
                    <FieldDisplay label="Gym Memberships" value={caseData.gym_memberships} />
                    <FieldDisplay label="Favorite Locations" value={caseData.favorite_locations} />
                    <FieldDisplay label="Travel Patterns" value={caseData.known_travel_patterns} />
                    <FieldDisplay label="Organizations/Churches" value={caseData.organizations_churches} />
                    <FieldDisplay label="Children's Schools" value={caseData.children_schools} />
                  </div>
                  {renderLeadsSection('living_situation', groupedLeads.living_situation || [])}
                </CollapsibleContent>
              </Collapsible>

              {/* Legal History Section */}
              <Collapsible open={sectionsOpen.legal}>
                <IntelSectionHeader 
                  icon={Scale} 
                  title="Legal History" 
                  open={sectionsOpen.legal} 
                  onToggle={() => toggleSection('legal')}
                  leadCount={(groupedLeads.legal_history || []).length}
                  onAdd={() => handleAddClick('legal_history')}
                />
                <CollapsibleContent className="pt-3">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <FieldDisplay label="Bankruptcy Filing" value={caseData.has_bankruptcy_filing} />
                    <FieldDisplay label="Bankruptcy Chapter" value={caseData.bankruptcy_chapter} />
                    <FieldDisplay label="Bankruptcy Case #" value={caseData.bankruptcy_case_number} />
                    <FieldDisplay label="Known Court Cases" value={caseData.known_court_cases} />
                    <FieldDisplay label="Known Divorces" value={caseData.known_divorces} />
                    <FieldDisplay label="Prior Garnishments" value={caseData.prior_garnishments} />
                    <FieldDisplay label="Prior Levies" value={caseData.prior_levies} />
                    <FieldDisplay label="Military Service" value={caseData.is_military_service_member} />
                    <FieldDisplay label="Military Branch" value={caseData.military_branch} />
                  </div>
                  {renderLeadsSection('legal_history', groupedLeads.legal_history || [])}
                </CollapsibleContent>
              </Collapsible>

              {/* Property Section */}
              <Collapsible open={sectionsOpen.assets}>
                <IntelSectionHeader 
                  icon={Home} 
                  title="Property & Real Estate" 
                  open={sectionsOpen.assets} 
                  onToggle={() => toggleSection('assets')}
                  leadCount={(groupedLeads.property || []).length}
                  onAdd={() => handleAddClick('property')}
                />
                <CollapsibleContent className="pt-3">
                  <div className="grid grid-cols-2 gap-3 text-sm mb-3">
                    <FieldDisplay label="Owns Home" value={caseData.address_ownership_history ? 'Yes' : null} />
                    <FieldDisplay label="Property Co-Owners" value={caseData.property_coowners} />
                  </div>
                  {renderLeadsSection('property', groupedLeads.property || [])}
                  
                  {/* Confirmed Assets subsection */}
                  {assets.length > 0 && (
                    <div className="mt-4 pt-3 border-t">
                      <p className="text-xs font-medium text-green-600 flex items-center gap-1 mb-2">
                        <CheckCircle2 className="h-3 w-3" />
                        Confirmed Assets ({assets.length})
                      </p>
                      <div className="space-y-2">
                      {assets.map(asset => (
                        <AssetEntryCard
                          key={asset.id}
                          asset={asset}
                          onDelete={() => handleDeleteAsset(asset.id)}
                        />
                        ))}
                      </div>
                    </div>
                  )}
                </CollapsibleContent>
              </Collapsible>
            </>
          )}
        </CardContent>
      </Card>

      <AddIntelligenceDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        caseId={caseId}
        defaultLeadType={addDialogType}
        lockType={true}
        onSuccess={handleSuccess}
      />
    </>
  );
}
