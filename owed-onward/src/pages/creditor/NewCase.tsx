import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Upload, ArrowLeft, ArrowRight, Check, HelpCircle } from "lucide-react";
import { SSNInput } from "@/components/ui/ssn-input";
import { SUPPORTED_STATES, generateCaseNumber } from "@/lib/stateConfig";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { RolodexAutocomplete } from "@/components/rolodex/RolodexAutocomplete";
import { RolodexQuickAddDialog } from "@/components/rolodex/RolodexQuickAddDialog";
import { UltimateDebtorQuestionnaire, initialUltimateDebtorData, type UltimateDebtorData } from "@/components/creditor/UltimateDebtorQuestionnaire";
import { DebtorPhotoUpload } from "@/components/creditor/DebtorPhotoUpload";
import type { RolodexOrganization, RolodexContactMethod } from "@/types/rolodex_types_uuid";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

// Helper to get primary contact method
function getPrimary<T extends RolodexContactMethod>(
  items: T[] = [], 
  kind: RolodexContactMethod["method_type"]
) {
  return items.find(m => m.method_type === kind && m.is_primary) || 
         items.find(m => m.method_type === kind);
}

interface CaseFormData {
  // Debtor Information
  debtor_first_name: string;
  debtor_middle_name: string;
  debtor_last_name: string;
  debtor_email: string;
  debtor_phone: string;
  debtor_ssn_full: string;
  debtor_dob: string;
  debtor_aliases: string;
  debtor_dl_number: string;
  debtor_dl_state: string;
  debtor_marital_status: string;
  debtor_spouse_name: string;
  debtor_approximate_age: string;
  debtor_gender: string;
  divorce_when: string;
  divorce_state: string;
  is_military_service_member: boolean;
  military_branch: string;
  military_id_number: string;
  debtor_address_line1: string;
  debtor_address_line2: string;
  debtor_city: string;
  debtor_state: string;
  debtor_zip_code: string;
  debtor_county: string;
  
  // Judgment Details
  court_name: string;
  court_case_number: string;
  judgment_date: string;
  original_judgment_amount: number;
  judgment_state: string;
  judgment_county: string; // County where judgment was entered (court jurisdiction)
  written_interest_clause_text: string;
  
  // Pre-Assignment Screening (Section 8.3)
  has_original_judgment_copy: string; // "yes" | "no" | ""
  previously_assigned: string; // "yes" | "no" | ""
  is_default_judgment: string; // "yes" | "no" | ""
  has_received_payments: string; // "yes" | "no" | ""
  payments_received_amount: number;
  has_bankruptcy_filing: string; // "yes" | "no" | ""
  debtor_moved_out_of_country: string; // "yes" | "no" | ""
  debtor_age_or_status: string;
  attorney_represented: string; // "yes" | "no" | ""
  judgment_against_business: string; // "yes" | "no" | ""
  screening_notes: string;
  
  // Additional
  notes: string;
}

export default function NewCase() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false); // Prevent duplicate submissions
  
  // File upload state
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [debtorPhotos, setDebtorPhotos] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Ultimate debtor questionnaire state
  const [ultimateDebtorData, setUltimateDebtorData] = useState<UltimateDebtorData>(initialUltimateDebtorData);
  
  const updateUltimateDebtorData = (field: string, value: any) => {
    setUltimateDebtorData(prev => ({ ...prev, [field]: value }));
  };
  
  // Capture referral code from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const refCode = params.get('ref');
    if (refCode) {
      sessionStorage.setItem('referral_code', refCode);
    }
  }, []);
  
  // Rolodex state
  const [selectedCourtId, setSelectedCourtId] = useState<string | null>(null);
  const [showQuickAddCourt, setShowQuickAddCourt] = useState(false);
  const [pendingCreateCourt, setPendingCreateCourt] = useState("");
  
  // Handle file selection
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles = files.filter(file => {
      const validTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (!validTypes.includes(file.type)) {
        toast.error(`${file.name}: Invalid file type. Use PDF, JPG, PNG, or WEBP.`);
        return false;
      }
      if (file.size > maxSize) {
        toast.error(`${file.name}: File too large. Maximum 10MB.`);
        return false;
      }
      return true;
    });
    setUploadedFiles(prev => [...prev, ...validFiles]);
  };
  
  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };
  
  const [formData, setFormData] = useState<CaseFormData>({
    debtor_first_name: "",
    debtor_middle_name: "",
    debtor_last_name: "",
    debtor_email: "",
    debtor_phone: "",
    debtor_ssn_full: "",
    debtor_dob: "",
    debtor_aliases: "",
    debtor_dl_number: "",
    debtor_dl_state: "",
    debtor_marital_status: "",
    debtor_spouse_name: "",
    debtor_approximate_age: "",
    debtor_gender: "",
    divorce_when: "",
    divorce_state: "",
    is_military_service_member: false,
    military_branch: "",
    military_id_number: "",
    debtor_address_line1: "",
    debtor_address_line2: "",
    debtor_city: "",
    debtor_state: "MI",
    debtor_zip_code: "",
    debtor_county: "",
    court_name: "",
    court_case_number: "",
    judgment_date: "",
    original_judgment_amount: 0,
    judgment_state: "MI",
    judgment_county: "",
    written_interest_clause_text: "",
    has_original_judgment_copy: "",
    previously_assigned: "",
    is_default_judgment: "",
    has_received_payments: "",
    payments_received_amount: 0,
    has_bankruptcy_filing: "",
    debtor_moved_out_of_country: "",
    debtor_age_or_status: "",
    attorney_represented: "",
    judgment_against_business: "",
    screening_notes: "",
    notes: "",
  });
  
  // Debtor Profile state (simplified - main data now in ultimateDebtorData)
  const [debtorProfile, setDebtorProfile] = useState<Record<string, any>>({
    owns_home: false,
    home_address: "",
    home_value_estimate: null,
    rents_home: false,
    rents_apartment: false,
    apartment_address: "",
    lives_out_of_state: false,
    out_of_state_location: "",
    is_employed: false,
    employer_name: "",
    employer_occupation: "",
    is_self_employed: false,
    self_employed_occupation: "",
    is_unemployed: false,
    last_known_employer: "",
    owns_car: false,
    car_year: "",
    car_make: "",
    car_model: "",
    owns_additional_cars: false,
    additional_cars_description: "",
    owns_boat: false,
    boat_description: "",
    owns_real_estate: false,
    real_estate_description: "",
    owns_rental_property: false,
    rental_address: "",
    rental_property_description: "",
    is_business_partner: false,
    business_partner_description: "",
    doing_business_as: "",
    is_incorporated: false,
    has_written_check: false,
    has_judgments_against_others: false,
    is_fugitive: false,
    is_military: false,
    has_filed_bankruptcy: false,
    intends_to_file_bankruptcy: false,
    prior_liens_description: "",
    prior_garnishments_description: "",
    additional_notes: "",
  });
  
  const updateDebtorProfile = (field: string, value: any) => {
    setDebtorProfile(prev => ({ ...prev, [field]: value }));
  };
  
  const updateFormData = (field: string, value: string | number | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    // Prevent duplicate submissions
    if (submitted || loading) {
      return;
    }
    
    setLoading(true);
    setSubmitted(true); // Mark as submitted immediately
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Get user's organization
      const { data: orgMember } = await supabase
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", user.id)
        .single();

      if (!orgMember) {
        toast.error("You must belong to an organization to submit cases");
        setSubmitted(false); // Allow retry
        return;
      }

      // Generate case number with state prefix
      const caseNumber = generateCaseNumber(formData.judgment_state, Date.now());

      // Combine name parts into full name
      const debtorFullName = [
        formData.debtor_first_name,
        formData.debtor_middle_name,
        formData.debtor_last_name
      ].filter(Boolean).join(" ");

      // Parse aliases into array
      const aliasesArray = formData.debtor_aliases
        ? formData.debtor_aliases.split(",").map(a => a.trim()).filter(Boolean)
        : null;

      // Convert screening answers to booleans
      const screeningData = {
        has_original_judgment_copy: formData.has_original_judgment_copy === "yes",
        previously_assigned: formData.previously_assigned === "yes",
        is_default_judgment: formData.is_default_judgment === "yes",
        has_received_payments: formData.has_received_payments === "yes",
        payments_received_amount: formData.has_received_payments === "yes" ? formData.payments_received_amount : null,
        has_bankruptcy_filing: formData.has_bankruptcy_filing === "yes",
        debtor_moved_out_of_country: formData.debtor_moved_out_of_country === "yes",
        debtor_age_or_status: formData.debtor_age_or_status || null,
        attorney_represented: formData.attorney_represented === "yes",
        judgment_against_business: formData.judgment_against_business === "yes",
        screening_notes: formData.screening_notes || null,
      };

      // Create case - include separated name fields for the new schema
      const { debtor_aliases, debtor_ssn_full, ...restFormData } = formData;
      
      // Extract last 4 from full SSN for backward compatibility
      const ssnLast4 = debtor_ssn_full ? debtor_ssn_full.replace(/\D/g, '').slice(-4) : null;
      
      // Prepare known associates as JSONB object
      const knownAssociates = {
        relatives: ultimateDebtorData.debtor_parents_names || '',
        roommates: ultimateDebtorData.debtor_roommates || '',
        coworkers: ultimateDebtorData.debtor_coworker_names || '',
        business_partners: ultimateDebtorData.known_associates || '',
      };
      
      const { data: newCase, error: caseError } = await supabase
        .from("cases")
        .insert({
          organization_id: orgMember.organization_id,
          creditor_id: user.id,
          case_number: caseNumber,
          status: "pending_review",
          ...restFormData,
          debtor_name: debtorFullName,
          debtor_aliases: aliasesArray,
          debtor_ssn_full: debtor_ssn_full || null,
          debtor_ssn_last4: ssnLast4,
          ...screeningData,
          // Ultimate questionnaire fields
          address_last_verified_date: ultimateDebtorData.address_last_verified_date || null,
          employment_last_verified_date: ultimateDebtorData.employment_last_verified_date || null,
          info_source: ultimateDebtorData.info_source || null,
          debtor_facebook_url: ultimateDebtorData.debtor_facebook_url || null,
          debtor_linkedin_url: ultimateDebtorData.debtor_linkedin_url || null,
          debtor_instagram_handle: ultimateDebtorData.debtor_instagram_handle || null,
          debtor_other_social: ultimateDebtorData.debtor_other_social || null,
          known_bank_name: ultimateDebtorData.known_bank_name || null,
          vehicle_license_plate: ultimateDebtorData.vehicle_license_plate || null,
          vehicle_description: ultimateDebtorData.vehicle_description || null,
          vehicle_color: ultimateDebtorData.vehicle_color || null,
          employer_name: ultimateDebtorData.employer_name || null,
          employer_address: ultimateDebtorData.employer_address || null,
          employer_phone: ultimateDebtorData.employer_phone || null,
          previous_addresses: ultimateDebtorData.previous_addresses.length > 0 ? ultimateDebtorData.previous_addresses : null,
          known_associates: knownAssociates,
          // Extended identity
          debtor_name_suffix: ultimateDebtorData.debtor_name_suffix || null,
          debtor_maiden_name: ultimateDebtorData.debtor_maiden_name || null,
          debtor_former_names: ultimateDebtorData.debtor_former_names || null,
          debtor_nicknames: ultimateDebtorData.debtor_nicknames || null,
          // Extended address
          debtor_po_boxes: ultimateDebtorData.debtor_po_boxes || null,
          cities_debtor_travels_works: ultimateDebtorData.cities_debtor_travels_works || null,
          known_landlord_names: ultimateDebtorData.known_landlord_names || null,
          service_of_process_address: ultimateDebtorData.service_of_process_address || null,
          original_contract_address: ultimateDebtorData.original_contract_address || null,
          // Extended employment
          employment_dates_approximate: ultimateDebtorData.employment_dates_approximate || null,
          debtor_industry: ultimateDebtorData.debtor_industry || null,
          debtor_certifications: ultimateDebtorData.debtor_certifications || null,
          debtor_work_schedule: ultimateDebtorData.debtor_work_schedule || null,
          is_gig_worker: ultimateDebtorData.is_gig_worker,
          debtor_work_locations: ultimateDebtorData.debtor_work_locations || null,
          debtor_coworker_names: ultimateDebtorData.debtor_coworker_names || null,
          // Extended vehicles
          recreational_vehicles: ultimateDebtorData.recreational_vehicles || null,
          commercial_vehicles: ultimateDebtorData.commercial_vehicles || null,
          drives_for_work: ultimateDebtorData.drives_for_work,
          // Extended financial
          direct_deposit_bank: ultimateDebtorData.direct_deposit_bank || null,
          payment_app_usernames: ultimateDebtorData.payment_app_usernames || null,
          bounced_check_bank: ultimateDebtorData.bounced_check_bank || null,
          receives_government_benefits: ultimateDebtorData.receives_government_benefits,
          // Extended relationships
          debtor_ex_spouse_name: ultimateDebtorData.debtor_ex_spouse_name || null,
          debtor_parents_names: ultimateDebtorData.debtor_parents_names || null,
          debtor_adult_children: ultimateDebtorData.debtor_adult_children || null,
          debtor_roommates: ultimateDebtorData.debtor_roommates || null,
          loan_cosigners: ultimateDebtorData.loan_cosigners || null,
          property_coowners: ultimateDebtorData.property_coowners || null,
          // Behavioral
          known_hobbies: ultimateDebtorData.known_hobbies || null,
          favorite_locations: ultimateDebtorData.favorite_locations || null,
          organizations_churches: ultimateDebtorData.organizations_churches || null,
          children_schools: ultimateDebtorData.children_schools || null,
          known_travel_patterns: ultimateDebtorData.known_travel_patterns || null,
          gym_memberships: ultimateDebtorData.gym_memberships || null,
          uniform_description: ultimateDebtorData.uniform_description || null,
          // Legal history
          bankruptcy_chapter: ultimateDebtorData.bankruptcy_chapter || null,
          bankruptcy_case_number: ultimateDebtorData.bankruptcy_case_number || null,
          employed_at_judgment_time: ultimateDebtorData.employed_at_judgment_time,
          successfully_served_address: ultimateDebtorData.successfully_served_address || null,
          debtor_appeared_in_court: ultimateDebtorData.debtor_appeared_in_court,
          used_different_names_contracts: ultimateDebtorData.used_different_names_contracts,
          known_major_life_events: ultimateDebtorData.known_major_life_events || null,
          // Business debtor fields
          debtor_owns_business: ultimateDebtorData.debtor_owns_business,
          debtor_business_name: ultimateDebtorData.debtor_business_name || null,
          debtor_business_type: ultimateDebtorData.debtor_business_type || null,
          debtor_business_ein: ultimateDebtorData.debtor_business_ein || null,
          debtor_business_address: ultimateDebtorData.debtor_business_address || null,
          debtor_business_city: ultimateDebtorData.debtor_business_city || null,
          debtor_business_state: ultimateDebtorData.debtor_business_state || null,
          debtor_business_zip: ultimateDebtorData.debtor_business_zip || null,
          debtor_business_phone: ultimateDebtorData.debtor_business_phone || null,
          debtor_business_website: ultimateDebtorData.debtor_business_website || null,
          debtor_registered_agent_name: ultimateDebtorData.debtor_registered_agent_name || null,
          debtor_registered_agent_address: ultimateDebtorData.debtor_registered_agent_address || null,
          debtor_business_officers: ultimateDebtorData.debtor_business_officers.length > 0 ? ultimateDebtorData.debtor_business_officers : null,
        } as any)
        .select()
        .single();

      if (caseError) throw caseError;

      // Create initial ledger entry for principal
      const { error: ledgerError } = await supabase
        .from("balance_ledger")
        .insert([{
          case_id: newCase.id,
          transaction_type: "adjustment",
          description: "Initial judgment amount",
          principal_amount: formData.original_judgment_amount,
          interest_amount: 0,
          cost_amount: 0,
          total_amount: formData.original_judgment_amount,
          balance_principal: formData.original_judgment_amount,
          balance_interest: 0,
          balance_costs: 0,
          balance_total: formData.original_judgment_amount,
          transaction_date: formData.judgment_date,
          created_by: user.id,
        }]);

      if (ledgerError) throw ledgerError;

      // Upload documents if any
      if (uploadedFiles.length > 0) {
        for (const file of uploadedFiles) {
          const fileExt = file.name.split('.').pop();
          const fileName = `${newCase.id}/${Date.now()}_${file.name}`;
          
          const { error: uploadError } = await supabase.storage
            .from('documents')
            .upload(fileName, file);
            
          if (uploadError) {
            console.warn(`Failed to upload ${file.name}:`, uploadError);
            continue;
          }
          
          // Create document record
          await supabase.from('documents').insert({
            case_id: newCase.id,
            organization_id: orgMember.organization_id,
            document_type: 'judgment_copy',
            file_name: file.name,
            file_path: fileName,
            uploaded_by: user.id,
            generation_method: 'upload',
          });
        }
      }

      // Upload debtor photos if any (aligned with batch submission pattern)
      if (debtorPhotos.length > 0) {
        for (const photo of debtorPhotos) {
          const fileName = `${newCase.id}/debtor_photos/${Date.now()}_${photo.name}`;
          
          const { error: uploadError } = await supabase.storage
            .from('documents')
            .upload(fileName, photo);
            
          if (uploadError) {
            console.warn(`Failed to upload debtor photo ${photo.name}:`, uploadError);
            continue;
          }
          
          // Create document record for debtor photo - use client_upload with document_category
          await supabase.from('documents').insert({
            case_id: newCase.id,
            organization_id: orgMember.organization_id,
            document_type: 'client_upload' as any,
            document_category: 'debtor_photo',
            file_name: photo.name,
            file_path: fileName,
            uploaded_by: user.id,
            generation_method: 'upload',
            analysis_status: 'pending',
          });
        }
      }

      // Link court via Rolodex
      if (selectedCourtId) {
        const { error: courtLinkErr } = await supabase
          .from("rolodex_org_roles")
          .insert({
            organization_id: selectedCourtId,
            related_type: "case",
            related_id: newCase.id,
            role: "court_of_record",
            valid_from: new Date().toISOString().slice(0, 10),
          });

        if (courtLinkErr) {
          console.warn("Court link failed:", courtLinkErr);
          toast.warning("Case created, but court link failed. You can add it later.");
        }
      }

      // Track referral if code exists
      const referralCode = sessionStorage.getItem('referral_code');
      if (referralCode) {
        try {
          await supabase.functions.invoke('track-referral', {
            body: {
              referral_code: referralCode,
              case_id: newCase.id,
              organization_id: orgMember.organization_id,
            }
          });
          sessionStorage.removeItem('referral_code');
          console.log('Referral tracked successfully');
        } catch (refError) {
          console.warn('Referral tracking failed:', refError);
          // Don't block case submission if referral tracking fails
        }
      }

      toast.success("Case submitted successfully! Awaiting review.");
      navigate("/creditor");
    } catch (error: any) {
      console.error("Error submitting case:", error);
      toast.error(error.message || "Failed to submit case");
      setSubmitted(false); // Allow retry on error
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { id: 1, title: "Screening", desc: "Pre-assignment screening" },
    { id: 2, title: "Debtor Info", desc: "Basic debtor information" },
    { id: 3, title: "Judgment", desc: "Court and judgment details" },
    { id: 4, title: "Documents", desc: "Upload supporting documents" },
    { id: 5, title: "Review", desc: "Acknowledge pricing & submit" },
  ];

  return (
    <DashboardLayout userRole="creditor">
      <div className="max-w-4xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Submit New Judgment</CardTitle>
            <CardDescription>
              Complete all steps to submit a judgment for review
            </CardDescription>
          </CardHeader>
          <CardContent>
          {/* Progress Steps */}
          <div className="flex items-center justify-between mb-8">
            {steps.map((step, idx) => (
              <div key={step.id} className="flex items-center flex-1">
                <div className="flex flex-col items-center flex-1">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${
                      currentStep >= step.id
                        ? "bg-primary text-primary-foreground border-primary"
                        : "border-muted-foreground text-muted-foreground"
                    }`}
                  >
                    {currentStep > step.id ? <Check className="h-5 w-5" /> : step.id}
                  </div>
                  <div className="text-xs mt-2 text-center">
                    <div className="font-medium">{step.title}</div>
                    <div className="text-muted-foreground">{step.desc}</div>
                  </div>
                </div>
                {idx < steps.length - 1 && (
                  <div
                    className={`h-0.5 flex-1 ${
                      currentStep > step.id ? "bg-primary" : "bg-muted"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          {/* Step Content */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="bg-primary/10 p-4 rounded-lg mb-6">
                <h3 className="font-semibold mb-2">Pre-Assignment Screening (Section 8.3)</h3>
                <p className="text-sm text-muted-foreground">
                  Please answer these questions to help us determine if we can successfully pursue this judgment.
                  You can still submit your case even if some answers indicate challenges.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="has_original_judgment_copy">Do you have a copy of the original judgment?</Label>
                  <Select 
                    value={formData.has_original_judgment_copy} 
                    onValueChange={(value) => updateFormData("has_original_judgment_copy", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="yes">Yes</SelectItem>
                      <SelectItem value="no">No (Not a deal breaker - we can get it from court)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="previously_assigned" className="text-destructive">
                      Has this judgment been previously assigned to anybody else? *
                    </Label>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <HelpCircle className="h-4 w-4 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p><strong>Previously assigned</strong> means you transferred collection rights to another company or individual in the past. If the judgment is still assigned to someone else, we cannot work on it.</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <Select 
                    value={formData.previously_assigned} 
                    onValueChange={(value) => updateFormData("previously_assigned", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="no">No</SelectItem>
                      <SelectItem value="yes">Yes (This is problematic)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="is_default_judgment">Is this a default judgment?</Label>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <HelpCircle className="h-4 w-4 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p>A <strong>default judgment</strong> is awarded when the defendant failed to respond to your lawsuit or didn't appear in court. This is common in small claims cases.</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <Select 
                    value={formData.is_default_judgment} 
                    onValueChange={(value) => updateFormData("is_default_judgment", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="yes">Yes</SelectItem>
                      <SelectItem value="no">No</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="has_received_payments">Have you or any creditors received any payments from the debtor?</Label>
                  <Select 
                    value={formData.has_received_payments} 
                    onValueChange={(value) => {
                      updateFormData("has_received_payments", value);
                      if (value === "no") updateFormData("payments_received_amount", 0);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="no">No</SelectItem>
                      <SelectItem value="yes">Yes</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {formData.has_received_payments === "yes" && (
                  <div>
                    <Label htmlFor="payments_received_amount">Amount of payments received ($)</Label>
                    <Input
                      id="payments_received_amount"
                      type="text"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={formData.payments_received_amount || ""}
                      onChange={(e) => {
                        const value = e.target.value.replace(/[^0-9.]/g, '');
                        updateFormData("payments_received_amount", parseFloat(value) || 0);
                      }}
                    />
                  </div>
                )}

                <div>
                  <Label htmlFor="has_bankruptcy_filing" className="text-destructive">
                    Have you or any creditors received notice of any bankruptcy filing? *
                  </Label>
                  <Select 
                    value={formData.has_bankruptcy_filing} 
                    onValueChange={(value) => updateFormData("has_bankruptcy_filing", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="no">No</SelectItem>
                      <SelectItem value="yes">Yes (This is problematic)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="debtor_moved_out_of_country" className="text-destructive">
                    Do you have any reason to believe the debtor has moved out of the country? *
                  </Label>
                  <Select 
                    value={formData.debtor_moved_out_of_country} 
                    onValueChange={(value) => updateFormData("debtor_moved_out_of_country", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="no">No</SelectItem>
                      <SelectItem value="yes">Yes (This is problematic)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="debtor_age_or_status">
                    Do you know the debtor's approximate age or if they are deceased?
                  </Label>
                  <Input
                    id="debtor_age_or_status"
                    placeholder="e.g., 'Approximately 45 years old' or 'Deceased' or 'Unknown'"
                    value={formData.debtor_age_or_status}
                    onChange={(e) => updateFormData("debtor_age_or_status", e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Debtors over 70 or deceased may be problematic unless significant non-exempt assets exist
                  </p>
                </div>

                <div>
                  <Label htmlFor="attorney_represented">Did an attorney represent you in this lawsuit?</Label>
                  <Select 
                    value={formData.attorney_represented} 
                    onValueChange={(value) => updateFormData("attorney_represented", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="no">No</SelectItem>
                      <SelectItem value="yes">Yes</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="judgment_against_business">Was the judgment awarded against a business?</Label>
                  <Select 
                    value={formData.judgment_against_business} 
                    onValueChange={(value) => updateFormData("judgment_against_business", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="no">No (Individual)</SelectItem>
                      <SelectItem value="yes">Yes (Business)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="screening_notes">Additional Screening Notes</Label>
                  <Textarea
                    id="screening_notes"
                    placeholder="Any additional information that might be relevant..."
                    value={formData.screening_notes}
                    onChange={(e) => updateFormData("screening_notes", e.target.value)}
                    rows={3}
                  />
                </div>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-6">
              {/* Name Fields */}
              <div>
                <h4 className="font-medium mb-3">Debtor Name</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="debtor_first_name">First Name *</Label>
                    <Input
                      id="debtor_first_name"
                      value={formData.debtor_first_name}
                      onChange={(e) => updateFormData("debtor_first_name", e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="debtor_middle_name">Middle Name</Label>
                    <Input
                      id="debtor_middle_name"
                      value={formData.debtor_middle_name}
                      onChange={(e) => updateFormData("debtor_middle_name", e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="debtor_last_name">Last Name *</Label>
                    <Input
                      id="debtor_last_name"
                      value={formData.debtor_last_name}
                      onChange={(e) => updateFormData("debtor_last_name", e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Contact Info */}
              <div>
                <h4 className="font-medium mb-3">Contact Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="debtor_email">Email</Label>
                    <Input
                      id="debtor_email"
                      type="email"
                      value={formData.debtor_email}
                      onChange={(e) => updateFormData("debtor_email", e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="debtor_phone">Phone</Label>
                    <Input
                      id="debtor_phone"
                      value={formData.debtor_phone}
                      onChange={(e) => updateFormData("debtor_phone", e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Personal Identifiers */}
              <div>
                <h4 className="font-medium mb-3">Personal Identifiers</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <Label htmlFor="debtor_ssn_full">Social Security Number</Label>
                    <SSNInput
                      value={formData.debtor_ssn_full}
                      onChange={(value) => updateFormData("debtor_ssn_full", value)}
                      placeholder="XXX-XX-XXXX"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Full SSN - stored securely</p>
                  </div>
                  <div>
                    <Label htmlFor="debtor_dob">Date of Birth</Label>
                    <Input
                      id="debtor_dob"
                      type="date"
                      value={formData.debtor_dob}
                      onChange={(e) => updateFormData("debtor_dob", e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="debtor_dl_number">Driver's License #</Label>
                    <Input
                      id="debtor_dl_number"
                      value={formData.debtor_dl_number}
                      onChange={(e) => updateFormData("debtor_dl_number", e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="debtor_dl_state">DL State</Label>
                    <Select 
                      value={formData.debtor_dl_state} 
                      onValueChange={(value) => updateFormData("debtor_dl_state", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select..." />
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
                </div>
              </div>

              {/* Personal Details & Family Information */}
              <div>
                <h4 className="font-medium mb-3">Personal Details & Family Information</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <Label htmlFor="debtor_approximate_age">Approximate Age</Label>
                    <Input
                      id="debtor_approximate_age"
                      type="number"
                      value={formData.debtor_approximate_age}
                      onChange={(e) => updateFormData("debtor_approximate_age", e.target.value)}
                      placeholder="If DOB unknown"
                    />
                  </div>
                  <div>
                    <Label htmlFor="debtor_gender">Gender</Label>
                    <Select 
                      value={formData.debtor_gender} 
                      onValueChange={(value) => updateFormData("debtor_gender", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="unknown">Unknown</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="debtor_marital_status">Marital Status</Label>
                    <Select 
                      value={formData.debtor_marital_status} 
                      onValueChange={(value) => updateFormData("debtor_marital_status", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="single">Single</SelectItem>
                        <SelectItem value="married">Married</SelectItem>
                        <SelectItem value="divorced">Divorced</SelectItem>
                        <SelectItem value="widowed">Widowed</SelectItem>
                        <SelectItem value="unknown">Unknown</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {formData.debtor_marital_status === "married" && (
                    <div>
                      <Label htmlFor="debtor_spouse_name">Spouse Name</Label>
                      <Input
                        id="debtor_spouse_name"
                        value={formData.debtor_spouse_name}
                        onChange={(e) => updateFormData("debtor_spouse_name", e.target.value)}
                        placeholder="Spouse's full name"
                      />
                    </div>
                  )}
                  {formData.debtor_marital_status === "divorced" && (
                    <>
                      <div>
                        <Label htmlFor="divorce_when">When Divorced</Label>
                        <Input
                          id="divorce_when"
                          value={formData.divorce_when}
                          onChange={(e) => updateFormData("divorce_when", e.target.value)}
                          placeholder="Year or timeframe"
                        />
                      </div>
                      <div>
                        <Label htmlFor="divorce_state">Divorce State</Label>
                        <Input
                          id="divorce_state"
                          value={formData.divorce_state}
                          onChange={(e) => updateFormData("divorce_state", e.target.value)}
                          placeholder="State where divorced"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Aliases */}
              <div>
                <Label htmlFor="debtor_aliases">Known Aliases</Label>
                <Input
                  id="debtor_aliases"
                  value={formData.debtor_aliases}
                  onChange={(e) => updateFormData("debtor_aliases", e.target.value)}
                  placeholder="Separate multiple aliases with commas"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Include maiden names, nicknames, or any other names the debtor may use
                </p>
              </div>

              {/* Military Service */}
              <div>
                <h4 className="font-medium mb-3">Military Service</h4>
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="is_military_service_member"
                      checked={formData.is_military_service_member}
                      onCheckedChange={(checked) => updateFormData("is_military_service_member", checked === true)}
                    />
                    <Label htmlFor="is_military_service_member" className="font-normal cursor-pointer">
                      Debtor is an active military service member or veteran
                    </Label>
                  </div>
                  {formData.is_military_service_member && (
                    <div className="grid grid-cols-2 gap-4 ml-6">
                      <div>
                        <Label htmlFor="military_branch">Military Branch</Label>
                        <Select 
                          value={formData.military_branch} 
                          onValueChange={(value) => updateFormData("military_branch", value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select branch..." />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="army">Army</SelectItem>
                            <SelectItem value="navy">Navy</SelectItem>
                            <SelectItem value="air_force">Air Force</SelectItem>
                            <SelectItem value="marines">Marines</SelectItem>
                            <SelectItem value="coast_guard">Coast Guard</SelectItem>
                            <SelectItem value="space_force">Space Force</SelectItem>
                            <SelectItem value="national_guard">National Guard</SelectItem>
                            <SelectItem value="unknown">Unknown</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="military_id_number">Military ID Number</Label>
                        <Input
                          id="military_id_number"
                          value={formData.military_id_number}
                          onChange={(e) => updateFormData("military_id_number", e.target.value)}
                          placeholder="If known"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Address */}
              <div>
                <h4 className="font-medium mb-3">Last Known Address</h4>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="debtor_address_line1">Address Line 1 *</Label>
                    <Input
                      id="debtor_address_line1"
                      value={formData.debtor_address_line1}
                      onChange={(e) => updateFormData("debtor_address_line1", e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="debtor_address_line2">Address Line 2</Label>
                    <Input
                      id="debtor_address_line2"
                      value={formData.debtor_address_line2}
                      onChange={(e) => updateFormData("debtor_address_line2", e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <Label htmlFor="debtor_city">City *</Label>
                      <Input
                        id="debtor_city"
                        value={formData.debtor_city}
                        onChange={(e) => updateFormData("debtor_city", e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="debtor_county">County</Label>
                      <Input
                        id="debtor_county"
                        value={formData.debtor_county}
                        onChange={(e) => updateFormData("debtor_county", e.target.value)}
                        placeholder="e.g., Wood"
                      />
                    </div>
                    <div>
                      <Label htmlFor="debtor_state">State *</Label>
                      <Select 
                        value={formData.debtor_state} 
                        onValueChange={(value) => updateFormData("debtor_state", value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select state" />
                        </SelectTrigger>
                        <SelectContent>
                          {SUPPORTED_STATES.map(state => (
                            <SelectItem key={state.code} value={state.code}>
                              {state.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="debtor_zip_code">ZIP Code *</Label>
                      <Input
                        id="debtor_zip_code"
                        value={formData.debtor_zip_code}
                        onChange={(e) => updateFormData("debtor_zip_code", e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Ultimate Debtor Intelligence Questionnaire - All 11 Sections */}
              <div className="mt-6">
                <UltimateDebtorQuestionnaire 
                  data={ultimateDebtorData}
                  onChange={updateUltimateDebtorData}
                />
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Court *</Label>
                <RolodexAutocomplete
                  type="court"
                  state={formData.judgment_state}
                  placeholder="Start typing court name…"
                  onSelect={(org: RolodexOrganization) => {
                    setSelectedCourtId(org.id);
                    updateFormData("court_name", org.display_name || org.legal_name);
                  }}
                  onCreateNew={(name: string) => {
                    setPendingCreateCourt(name);
                    setShowQuickAddCourt(true);
                  }}
                />

              <RolodexQuickAddDialog
                  defaultName={pendingCreateCourt}
                  defaultType="court"
                  lockType={true}
                  open={showQuickAddCourt}
                  onOpenChange={(open) => {
                    setShowQuickAddCourt(open);
                    if (!open) setPendingCreateCourt("");
                  }}
                  onCreated={(org) => {
                    toast.success("Court created and selected.");
                    setSelectedCourtId(org.id);
                    updateFormData("court_name", org.display_name || org.legal_name);
                    setShowQuickAddCourt(false);
                    setPendingCreateCourt("");
                  }}
                />
              </div>
              <div>
                <Label htmlFor="court_case_number">Court Case Number</Label>
                <Input
                  id="court_case_number"
                  value={formData.court_case_number}
                  onChange={(e) => updateFormData("court_case_number", e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="judgment_date">Judgment Date *</Label>
                  <Input
                    id="judgment_date"
                    type="date"
                    value={formData.judgment_date}
                    onChange={(e) => updateFormData("judgment_date", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="original_judgment_amount">Judgment Amount ($) *</Label>
                  <Input
                    id="original_judgment_amount"
                    type="number"
                    step="0.01"
                    value={formData.original_judgment_amount}
                    onChange={(e) => updateFormData("original_judgment_amount", parseFloat(e.target.value))}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="judgment_state">Judgment State *</Label>
                  <Select 
                    value={formData.judgment_state} 
                    onValueChange={(value) => updateFormData("judgment_state", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select state" />
                    </SelectTrigger>
                    <SelectContent>
                      {SUPPORTED_STATES.map(state => (
                        <SelectItem key={state.code} value={state.code}>
                          {state.name} ({state.interestRate})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="judgment_county">Judgment County *</Label>
                  <Input
                    id="judgment_county"
                    value={formData.judgment_county}
                    onChange={(e) => updateFormData("judgment_county", e.target.value)}
                    placeholder="County where judgment was entered"
                    required
                  />
                  <p className="text-xs text-muted-foreground mt-1">Court jurisdiction county</p>
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <Label htmlFor="written_interest_clause_text">Interest Clause (from judgment)</Label>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <HelpCircle className="h-4 w-4 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p>If your judgment specifies an interest rate (e.g., "10% per annum"), copy that exact language here. This may allow for a higher interest rate than the state default.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <Textarea
                  id="written_interest_clause_text"
                  placeholder="e.g., 'Interest at 10% per annum from date of judgment'"
                  value={formData.written_interest_clause_text}
                  onChange={(e) => updateFormData("written_interest_clause_text", e.target.value)}
                  rows={3}
                />
              </div>
              <div>
                <Label htmlFor="notes">Additional Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => updateFormData("notes", e.target.value)}
                  rows={3}
                />
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-6">
              {/* Debtor Photo Upload */}
              <DebtorPhotoUpload 
                photos={debtorPhotos}
                onPhotosChange={setDebtorPhotos}
                maxPhotos={5}
              />
              
              {/* Document Upload */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Supporting Documents</CardTitle>
                  <CardDescription>
                    Upload copies of your judgment, any court documents, or other supporting evidence.
                    Accepted formats: PDF, JPG, PNG, WEBP (max 10MB each)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    multiple
                    className="hidden"
                  />
                  
                  <div 
                    className="border-2 border-dashed border-muted rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-sm text-muted-foreground mb-2">
                      Click to select files or drag and drop
                    </p>
                    <Button variant="outline" type="button">
                      Select Files
                    </Button>
                  </div>
                  
                  {uploadedFiles.length > 0 && (
                    <div className="space-y-2 mt-4">
                      <Label>Selected Files ({uploadedFiles.length})</Label>
                      {uploadedFiles.map((file, index) => (
                        <div key={index} className="flex items-center justify-between bg-muted p-3 rounded-lg">
                          <div className="flex items-center gap-2">
                            <Upload className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">{file.name}</span>
                            <span className="text-xs text-muted-foreground">
                              ({(file.size / 1024 / 1024).toFixed(2)} MB)
                            </span>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => removeFile(index)}
                            className="text-destructive hover:text-destructive"
                          >
                            Remove
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
              
              <p className="text-xs text-muted-foreground">
                Documents will be uploaded when you submit the case. You can also add documents later from your case dashboard.
              </p>
            </div>
          )}

          {currentStep === 5 && (
            <div className="space-y-6">
              <div className="bg-muted p-6 rounded-lg">
                <h3 className="font-semibold mb-4">Review & Pricing Acknowledgment</h3>
                <div className="space-y-2 text-sm">
                  <p><strong>Debtor:</strong> {[formData.debtor_first_name, formData.debtor_middle_name, formData.debtor_last_name].filter(Boolean).join(" ")}</p>
                  <p><strong>Judgment Amount:</strong> ${formData.original_judgment_amount.toFixed(2)}</p>
                  <p><strong>Judgment Date:</strong> {formData.judgment_date}</p>
                  <p><strong>Court:</strong> {formData.court_name}</p>
                  <p><strong>State:</strong> {formData.judgment_state}</p>
                </div>
              </div>
              <div className="bg-primary/10 p-6 rounded-lg">
                <h4 className="font-semibold mb-2">Commission Structure</h4>
                <p className="text-sm mb-4">
                  Our commission is based on successfully collected amounts. Rates are tiered by volume:
                </p>
                <ul className="text-sm space-y-1">
                  <li>• 1-4 cases: 50% commission</li>
                  <li>• 5-9 cases: 45% commission</li>
                  <li>• 10-24 cases: 40% commission</li>
                  <li>• 25+ cases: 35% commission</li>
                </ul>
                <p className="text-xs text-muted-foreground mt-4">
                  Commission rate is locked at case assignment. Recoverable costs are deducted before commission split.
                </p>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8">
            <Button
              variant="outline"
              onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
              disabled={currentStep === 1 || loading}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>
            {currentStep < 5 ? (
              <Button onClick={() => setCurrentStep(currentStep + 1)}>
                Next
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={loading || submitted}>
                {loading ? "Submitting..." : submitted ? "Submitted" : "Submit Case"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
      </div>
    </DashboardLayout>
  );
}
