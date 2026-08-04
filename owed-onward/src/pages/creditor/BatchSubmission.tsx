import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import { Trash2, Plus, Upload, Camera, FileSpreadsheet, PenLine } from "lucide-react";
import { SSNInput } from "@/components/ui/ssn-input";
import { calculateBatchScore } from "@/lib/batchScoring";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { BatchIntelligence } from "@/components/creditor/BatchIntelligence";
import { UltimateDebtorQuestionnaire, initialUltimateDebtorData, type UltimateDebtorData } from "@/components/creditor/UltimateDebtorQuestionnaire";
import { RolodexAutocomplete } from "@/components/rolodex/RolodexAutocomplete";
import { RolodexQuickAddDialog } from "@/components/rolodex/RolodexQuickAddDialog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown } from "lucide-react";
import type { RolodexOrganization } from "@/types/rolodex_types_uuid";
import { CategorizedPhotoUpload, type CategorizedPhoto } from "@/components/creditor/CategorizedPhotoUpload";
import { BulkCSVUpload } from "@/components/creditor/BulkCSVUpload";

interface CaseBasicInfo {
  tempId: string;
  case_number: string;
  debtor_first_name: string;
  debtor_middle_name: string;
  debtor_last_name: string;
  court_name: string;
  court_id?: string;
  judgment_date: string;
  original_judgment_amount: string;
  judgment_state: string;
  judgment_county: string;
  debtor_address_line1?: string;
  debtor_address_line2?: string;
  debtor_city?: string;
  debtor_state?: string;
  debtor_zip_code?: string;
  debtor_county?: string;
  debtor_email?: string;
  debtor_phone?: string;
  debtor_ssn_full?: string;
  debtor_dob?: string;
  debtor_dl_number?: string;
  debtor_dl_state?: string;
  debtor_marital_status?: string;
  debtor_spouse_name?: string;
  debtor_aliases?: string;
  debtor_approximate_age?: string;
  debtor_gender?: string;
  divorce_when?: string;
  divorce_state?: string;
  is_military_service_member?: boolean;
  military_branch?: string;
  military_id_number?: string;
  // Photos for this case
  photos: CategorizedPhoto[];
  // Ultimate questionnaire data
  ultimateData: UltimateDebtorData;
}

interface ScreeningQuestion {
  id: string;
  question: string;
  field: string;
  type: "boolean" | "text" | "number";
}

const SCREENING_QUESTIONS: ScreeningQuestion[] = [
  { id: "q1", question: "Were any of these judgments previously assigned to another agency?", field: "previously_assigned", type: "boolean" },
  { id: "q2", question: "Did an attorney represent you in obtaining these judgments?", field: "attorney_represented", type: "boolean" },
  { id: "q3", question: "Do you have copies of the original judgments?", field: "has_original_judgment_copy", type: "boolean" },
  { id: "q4", question: "Are any of these default judgments?", field: "is_default_judgment", type: "boolean" },
  { id: "q5", question: "Have you received any payments on these judgments?", field: "has_received_payments", type: "boolean" },
  { id: "q6", question: "Has the debtor filed for bankruptcy?", field: "has_bankruptcy_filing", type: "boolean" },
  { id: "q7", question: "Has the debtor moved out of the country?", field: "debtor_moved_out_of_country", type: "boolean" },
  { id: "q8", question: "Were any judgments awarded against a business?", field: "judgment_against_business", type: "boolean" },
];

export default function BatchSubmission() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const batchIdParam = searchParams.get("batchId");
  const editParam = searchParams.get("edit");
  
  const [step, setStep] = useState(1);
  const [batchName, setBatchName] = useState("");
  const [batchId, setBatchId] = useState<string | null>(batchIdParam);
  const [cases, setCases] = useState<CaseBasicInfo[]>([]);
  const [screeningAnswers, setScreeningAnswers] = useState<Record<string, { answer: boolean | string; appliesTo: string[] }>>({});
  const [documents, setDocuments] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Import mode: 'select' | 'manual' | 'csv'
  const [importMode, setImportMode] = useState<'select' | 'manual' | 'csv'>('select');
  
  // Court quick add dialog state
  const [showQuickAddCourt, setShowQuickAddCourt] = useState(false);
  const [pendingCreateCourt, setPendingCreateCourt] = useState("");
  const [activeCourtCaseId, setActiveCourtCaseId] = useState<string | null>(null);
  
  // Track which case's questionnaire is expanded
  const [expandedQuestionnaires, setExpandedQuestionnaires] = useState<Set<string>>(new Set());

  const toggleQuestionnaire = (tempId: string) => {
    setExpandedQuestionnaires(prev => {
      const newSet = new Set(prev);
      if (newSet.has(tempId)) {
        newSet.delete(tempId);
      } else {
        newSet.add(tempId);
      }
      return newSet;
    });
  };

  const addCase = () => {
    setCases([...cases, {
      tempId: `temp-${Date.now()}`,
      case_number: "",
      debtor_first_name: "",
      debtor_middle_name: "",
      debtor_last_name: "",
      court_name: "",
      court_id: undefined,
      judgment_date: "",
      original_judgment_amount: "",
      judgment_state: "",
      judgment_county: "",
      debtor_address_line1: "",
      debtor_address_line2: "",
      debtor_city: "",
      debtor_state: "",
      debtor_zip_code: "",
      debtor_county: "",
      is_military_service_member: false,
      ultimateData: { ...initialUltimateDebtorData },
      photos: [],
    }]);
  };

  // Handle CSV import - convert imported data to CaseBasicInfo format
  // Maps all CSV fields to CaseBasicInfo and UltimateDebtorData structures
  const handleCSVImport = (importedCases: any[]) => {
    const convertedCases: CaseBasicInfo[] = importedCases.map((c, idx) => ({
      tempId: `csv-${Date.now()}-${idx}`,
      case_number: c.court_case_number || `BATCH-${Date.now()}-${idx + 1}`,
      debtor_first_name: c.debtor_first_name || "",
      debtor_middle_name: c.debtor_middle_name || "",
      debtor_last_name: c.debtor_last_name || "",
      court_name: c.court_name || "",
      court_id: undefined,
      judgment_date: c.judgment_date || "",
      original_judgment_amount: String(c.original_judgment_amount || ""),
      judgment_state: c.judgment_state || "",
      judgment_county: c.judgment_county || "",
      debtor_address_line1: c.debtor_address_line1 || "",
      debtor_address_line2: c.debtor_address_line2 || "",
      debtor_city: c.debtor_city || "",
      debtor_state: c.debtor_state || "",
      debtor_zip_code: c.debtor_zip_code || "",
      debtor_county: c.debtor_county || "",
      debtor_email: c.debtor_email || "",
      debtor_phone: c.debtor_phone || "",
      debtor_ssn_full: c.debtor_ssn_full || (c.debtor_ssn_last4 ? `*****${c.debtor_ssn_last4}` : ""),
      debtor_dob: c.debtor_dob || "",
      debtor_dl_number: c.debtor_dl_number || "",
      debtor_dl_state: c.debtor_dl_state || "",
      debtor_marital_status: c.debtor_marital_status || "",
      debtor_spouse_name: c.debtor_spouse_name || "",
      debtor_aliases: Array.isArray(c.debtor_aliases) ? c.debtor_aliases.join(", ") : (c.debtor_aliases || ""),
      debtor_approximate_age: c.debtor_age_or_status || "",
      debtor_gender: c.debtor_gender || "",
      is_military_service_member: c.is_military_service_member || false,
      military_branch: c.military_branch || "",
      military_id_number: c.military_id_number || "",
      ultimateData: { 
        ...initialUltimateDebtorData,
        // Map CSV fields to ultimate questionnaire
        knownBankName: c.known_bank_name || "",
        directDepositBank: c.direct_deposit_bank || "",
        bouncedCheckBank: c.bounced_check_bank || "",
        // Vehicle info
        vehicleDescription: c.vehicle_description || [c.vehicle_year, c.vehicle_make, c.vehicle_model, c.vehicle_color].filter(Boolean).join(' ') || "",
        vehicleLicensePlate: c.vehicle_license_plate || "",
        vehicleColor: c.vehicle_color || "",
        // Social media
        facebookUrl: c.debtor_facebook_url || "",
        instagramHandle: c.debtor_instagram_handle || "",
        linkedinUrl: c.debtor_linkedin_url || "",
        otherSocial: c.debtor_other_social || "",
        // Employment
        employerName: c.employer_name || "",
        employerAddress: c.employer_address || "",
        employerPhone: c.employer_phone || "",
        debtorIndustry: c.debtor_industry || "",
        // Relationships
        spouseName: c.debtor_spouse_name || "",
        exSpouseName: c.debtor_ex_spouse_name || "",
        parentNames: c.debtor_parents_names || "",
        adultChildren: c.debtor_adult_children || "",
        roommates: c.debtor_roommates || "",
        knownAssociates: c.debtor_known_associates || "",
        // Business
        businessName: c.debtor_business_name || "",
        businessType: c.debtor_business_type || "",
        businessEIN: c.debtor_business_ein || "",
        businessAddress: c.debtor_business_address || "",
        businessWebsite: c.debtor_business_website || "",
        // Lifestyle
        knownHobbies: c.known_hobbies || "",
        favoriteLocations: c.favorite_locations || "",
        gymMemberships: c.gym_memberships || "",
        organizationsChurches: c.organizations_churches || "",
        // Legal history
        hasBankruptcyFiling: c.has_bankruptcy_filing || false,
        bankruptcyChapter: c.bankruptcy_chapter || "",
        knownDivorces: c.known_divorces || "",
        knownCourtCases: c.known_court_cases || "",
        priorGarnishments: c.prior_garnishments || "",
        priorLevies: c.prior_levies || "",
      },
      photos: [],
    }));

    setCases(convertedCases);
    setImportMode('manual'); // Switch to manual mode to review/edit imported cases
    toast.success(`Imported ${convertedCases.length} cases. Review and edit as needed.`);
  };

  const updateCasePhotos = (tempId: string, photos: CategorizedPhoto[]) => {
    setCases(cases.map(c => c.tempId === tempId ? { ...c, photos } : c));
  };

  const removeCase = (tempId: string) => {
    setCases(cases.filter(c => c.tempId !== tempId));
  };

  const updateCase = (tempId: string, field: keyof CaseBasicInfo, value: string | boolean) => {
    setCases(cases.map(c => c.tempId === tempId ? { ...c, [field]: value } : c));
  };

  const updateUltimateData = (tempId: string, field: string, value: any) => {
    setCases(cases.map(c => {
      if (c.tempId === tempId) {
        return {
          ...c,
          ultimateData: { ...c.ultimateData, [field]: value }
        };
      }
      return c;
    }));
  };

  const handleScreeningAnswer = (questionId: string, field: string, answer: boolean) => {
    setScreeningAnswers(prev => ({
      ...prev,
      [questionId]: {
        answer,
        appliesTo: answer ? cases.map(c => c.tempId) : [],
        field,
      }
    }));
  };

  const toggleCaseForQuestion = (questionId: string, tempId: string) => {
    setScreeningAnswers(prev => {
      const current = prev[questionId] || { answer: false, appliesTo: [] };
      const appliesTo = current.appliesTo.includes(tempId)
        ? current.appliesTo.filter(id => id !== tempId)
        : [...current.appliesTo, tempId];
      
      return {
        ...prev,
        [questionId]: { ...current, appliesTo }
      };
    });
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);

      // Get user and org
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data: orgMember } = await supabase
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", user.id)
        .single();

      if (!orgMember) throw new Error("No organization found");

      let currentBatchId = batchId;

      // Create or update batch
      if (!currentBatchId) {
        const { data: batch, error: batchError } = await supabase
          .from("case_batches")
          .insert({
            organization_id: orgMember.organization_id,
            submitted_by: user.id,
            batch_name: batchName || `Batch ${new Date().toLocaleDateString()}`,
            batch_status: "submitted",
            submitted_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (batchError) throw batchError;
        currentBatchId = batch.id;
      } else {
        const { error: updateError } = await supabase
          .from("case_batches")
          .update({
            batch_name: batchName,
            batch_status: "submitted",
            submitted_at: new Date().toISOString(),
          })
          .eq("id", currentBatchId);

        if (updateError) throw updateError;
      }

      // Insert cases with all fields
      const casesToInsert = cases.map(caseInfo => {
        const debtorFullName = [
          caseInfo.debtor_first_name,
          caseInfo.debtor_middle_name,
          caseInfo.debtor_last_name
        ].filter(Boolean).join(" ");
        
        const aliasesArray = caseInfo.debtor_aliases 
          ? caseInfo.debtor_aliases.split(",").map(a => a.trim()).filter(Boolean) 
          : null;
          
        const ud = caseInfo.ultimateData;
        
        // Prepare known associates as JSONB
        const knownAssociates = {
          relatives: ud.debtor_parents_names || '',
          roommates: ud.debtor_roommates || '',
          coworkers: ud.debtor_coworker_names || '',
          business_partners: ud.known_associates || '',
        };

        const caseData: any = {
          batch_id: currentBatchId,
          organization_id: orgMember.organization_id,
          creditor_id: user.id,
          case_number: caseInfo.case_number,
          debtor_name: debtorFullName,
          debtor_first_name: caseInfo.debtor_first_name,
          debtor_middle_name: caseInfo.debtor_middle_name,
          debtor_last_name: caseInfo.debtor_last_name,
          court_name: caseInfo.court_name,
          judgment_date: caseInfo.judgment_date,
          original_judgment_amount: parseFloat(caseInfo.original_judgment_amount),
          judgment_state: caseInfo.judgment_state,
          judgment_county: caseInfo.judgment_county || null,
          debtor_address_line1: caseInfo.debtor_address_line1 || null,
          debtor_address_line2: caseInfo.debtor_address_line2 || null,
          debtor_city: caseInfo.debtor_city || null,
          debtor_state: caseInfo.debtor_state || null,
          debtor_zip_code: caseInfo.debtor_zip_code || null,
          debtor_county: caseInfo.debtor_county || null,
          debtor_email: caseInfo.debtor_email || null,
          debtor_phone: caseInfo.debtor_phone || null,
          debtor_ssn_full: caseInfo.debtor_ssn_full || null,
          debtor_ssn_last4: caseInfo.debtor_ssn_full ? caseInfo.debtor_ssn_full.replace(/\D/g, '').slice(-4) : null,
          debtor_dob: caseInfo.debtor_dob || null,
          debtor_dl_number: caseInfo.debtor_dl_number || null,
          debtor_dl_state: caseInfo.debtor_dl_state || null,
          debtor_marital_status: caseInfo.debtor_marital_status || null,
          debtor_spouse_name: ud.debtor_spouse_name || caseInfo.debtor_spouse_name || null,
          debtor_aliases: aliasesArray,
          is_military_service_member: caseInfo.is_military_service_member || false,
          military_branch: caseInfo.military_branch || null,
          military_id_number: caseInfo.military_id_number || null,
          status: "pending_review",
          submitted_at: new Date().toISOString(),
          // Ultimate questionnaire fields
          address_last_verified_date: ud.address_last_verified_date || null,
          employment_last_verified_date: ud.employment_last_verified_date || null,
          info_source: ud.info_source || null,
          debtor_facebook_url: ud.debtor_facebook_url || null,
          debtor_linkedin_url: ud.debtor_linkedin_url || null,
          debtor_instagram_handle: ud.debtor_instagram_handle || null,
          debtor_other_social: ud.debtor_other_social || null,
          known_bank_name: ud.known_bank_name || null,
          vehicle_license_plate: ud.vehicle_license_plate || null,
          vehicle_description: ud.vehicle_description || null,
          vehicle_color: ud.vehicle_color || null,
          employer_name: ud.employer_name || null,
          employer_address: ud.employer_address || null,
          employer_phone: ud.employer_phone || null,
          previous_addresses: ud.previous_addresses.length > 0 ? ud.previous_addresses : null,
          known_associates: knownAssociates,
          // Extended identity
          debtor_name_suffix: ud.debtor_name_suffix || null,
          debtor_maiden_name: ud.debtor_maiden_name || null,
          debtor_former_names: ud.debtor_former_names || null,
          debtor_nicknames: ud.debtor_nicknames || null,
          // Extended address
          debtor_po_boxes: ud.debtor_po_boxes || null,
          cities_debtor_travels_works: ud.cities_debtor_travels_works || null,
          known_landlord_names: ud.known_landlord_names || null,
          service_of_process_address: ud.service_of_process_address || null,
          original_contract_address: ud.original_contract_address || null,
          // Extended employment
          employment_dates_approximate: ud.employment_dates_approximate || null,
          debtor_industry: ud.debtor_industry || null,
          debtor_certifications: ud.debtor_certifications || null,
          debtor_work_schedule: ud.debtor_work_schedule || null,
          is_gig_worker: ud.is_gig_worker,
          debtor_work_locations: ud.debtor_work_locations || null,
          debtor_coworker_names: ud.debtor_coworker_names || null,
          // Extended vehicles
          recreational_vehicles: ud.recreational_vehicles || null,
          commercial_vehicles: ud.commercial_vehicles || null,
          drives_for_work: ud.drives_for_work,
          // Additional identity fields
          debtor_gender: caseInfo.debtor_gender || null,
          debtor_age_or_status: caseInfo.debtor_approximate_age || null,
          // Extended financial
          direct_deposit_bank: ud.direct_deposit_bank || null,
          payment_app_usernames: ud.payment_app_usernames || null,
          bounced_check_bank: ud.bounced_check_bank || null,
          receives_government_benefits: ud.receives_government_benefits,
          // Extended relationships
          debtor_ex_spouse_name: ud.debtor_ex_spouse_name || null,
          debtor_parents_names: ud.debtor_parents_names || null,
          debtor_adult_children: ud.debtor_adult_children || null,
          debtor_roommates: ud.debtor_roommates || null,
          loan_cosigners: ud.loan_cosigners || null,
          property_coowners: ud.property_coowners || null,
          // Behavioral
          known_hobbies: ud.known_hobbies || null,
          favorite_locations: ud.favorite_locations || null,
          organizations_churches: ud.organizations_churches || null,
          children_schools: ud.children_schools || null,
          known_travel_patterns: ud.known_travel_patterns || null,
          gym_memberships: ud.gym_memberships || null,
          uniform_description: ud.uniform_description || null,
          // Legal history
          bankruptcy_chapter: ud.bankruptcy_chapter || null,
          bankruptcy_case_number: ud.bankruptcy_case_number || null,
          employed_at_judgment_time: ud.employed_at_judgment_time,
          successfully_served_address: ud.successfully_served_address || null,
          debtor_appeared_in_court: ud.debtor_appeared_in_court,
          used_different_names_contracts: ud.used_different_names_contracts,
          known_major_life_events: ud.known_major_life_events || null,
          // Business debtor fields
          debtor_owns_business: ud.debtor_owns_business,
          debtor_business_name: ud.debtor_business_name || null,
          debtor_business_type: ud.debtor_business_type || null,
          debtor_business_ein: ud.debtor_business_ein || null,
          debtor_business_address: ud.debtor_business_address || null,
          debtor_business_city: ud.debtor_business_city || null,
          debtor_business_state: ud.debtor_business_state || null,
          debtor_business_zip: ud.debtor_business_zip || null,
          debtor_business_phone: ud.debtor_business_phone || null,
          debtor_business_website: ud.debtor_business_website || null,
          debtor_registered_agent_name: ud.debtor_registered_agent_name || null,
          debtor_registered_agent_address: ud.debtor_registered_agent_address || null,
          debtor_business_officers: ud.debtor_business_officers.length > 0 ? ud.debtor_business_officers : null,
        };

        // Apply screening answers
        Object.values(screeningAnswers).forEach((answer: any) => {
          if (answer.appliesTo.includes(caseInfo.tempId)) {
            caseData[answer.field] = answer.answer;
          }
        });

        return caseData;
      });

      const { error: casesError } = await supabase
        .from("cases")
        .insert(casesToInsert);

      if (casesError) throw casesError;

      // Get inserted cases to map photos
      const { data: insertedCases } = await supabase
        .from("cases")
        .select("id, case_number")
        .eq("batch_id", currentBatchId);

      // Upload per-case photos
      for (const caseInfo of cases) {
        if (caseInfo.photos.length === 0) continue;
        
        // Find the inserted case ID
        const insertedCase = insertedCases?.find(c => c.case_number === caseInfo.case_number);
        if (!insertedCase) continue;

        for (const photo of caseInfo.photos) {
          const fileName = `${Date.now()}-${photo.file.name}`;
          const filePath = `${orgMember.organization_id}/${insertedCase.id}/${fileName}`;
          
          const { error: uploadError } = await supabase.storage
            .from("documents")
            .upload(filePath, photo.file);

          if (uploadError) {
            console.error("Photo upload error:", uploadError);
            continue;
          }

          await supabase.from("documents").insert({
            case_id: insertedCase.id,
            file_name: photo.file.name,
            file_path: filePath,
            file_size: photo.file.size,
            mime_type: photo.file.type,
            document_type: "client_upload" as any,
            document_category: photo.category,
            organization_id: orgMember.organization_id,
            uploaded_by: user.id,
            analysis_status: "pending",
          });
        }
      }

      // Upload batch-level documents if any
      if (documents.length > 0) {
        for (const doc of documents) {
          const filePath = `${orgMember.organization_id}/${currentBatchId}/${doc.name}`;
          
          const { error: uploadError } = await supabase.storage
            .from("documents")
            .upload(filePath, doc);

          if (uploadError) {
            console.error("Document upload error:", uploadError);
            continue;
          }

          await supabase.from("documents").insert({
            file_name: doc.name,
            file_path: filePath,
            file_size: doc.size,
            mime_type: doc.type,
            document_type: "judgment",
            organization_id: orgMember.organization_id,
            uploaded_by: user.id,
          });
        }
      }

      toast.success(`Batch submitted successfully with ${cases.length} cases!`);
      navigate("/creditor/batch-history");
    } catch (error: any) {
      console.error("Submission error:", error);
      toast.error(error.message || "Failed to submit batch");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout userRole="creditor">
      <div className="container mx-auto py-8 max-w-6xl">
        {/* Court Quick Add Dialog */}
        <RolodexQuickAddDialog
          defaultName={pendingCreateCourt}
          defaultType="court"
          lockType={true}
          open={showQuickAddCourt}
          onOpenChange={(open) => {
            setShowQuickAddCourt(open);
            if (!open) {
              setPendingCreateCourt("");
              setActiveCourtCaseId(null);
            }
          }}
          onCreated={(org) => {
            if (activeCourtCaseId) {
              updateCase(activeCourtCaseId, "court_id", org.id);
              updateCase(activeCourtCaseId, "court_name", org.display_name || org.legal_name);
            }
            toast.success("Court created and selected.");
            setShowQuickAddCourt(false);
            setPendingCreateCourt("");
            setActiveCourtCaseId(null);
          }}
        />
        
        <Card>
        <CardHeader>
          <CardTitle>Submit Multiple Judgments (Batch Submission)</CardTitle>
          <div className="flex gap-2 mt-4">
            <div className={`flex-1 h-2 rounded ${step >= 1 ? 'bg-primary' : 'bg-muted'}`} />
            <div className={`flex-1 h-2 rounded ${step >= 2 ? 'bg-primary' : 'bg-muted'}`} />
            <div className={`flex-1 h-2 rounded ${step >= 3 ? 'bg-primary' : 'bg-muted'}`} />
          </div>
        </CardHeader>
        <CardContent>
          {step === 1 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label>Batch Name (Optional)</Label>
                <Input
                  placeholder="e.g., Q4 2024 Judgments"
                  value={batchName}
                  onChange={(e) => setBatchName(e.target.value)}
                />
              </div>

              {/* Mode Selection */}
              {importMode === 'select' && cases.length === 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card 
                    className="p-6 cursor-pointer hover:border-primary transition-colors"
                    onClick={() => setImportMode('manual')}
                  >
                    <div className="flex flex-col items-center text-center gap-3">
                      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <PenLine className="h-6 w-6 text-primary" />
                      </div>
                      <h3 className="font-semibold">Manual Entry</h3>
                      <p className="text-sm text-muted-foreground">
                        Enter cases one by one with full form fields. Best for 1-10 cases.
                      </p>
                    </div>
                  </Card>
                  <Card 
                    className="p-6 cursor-pointer hover:border-primary transition-colors"
                    onClick={() => setImportMode('csv')}
                  >
                    <div className="flex flex-col items-center text-center gap-3">
                      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <FileSpreadsheet className="h-6 w-6 text-primary" />
                      </div>
                      <h3 className="font-semibold">CSV Import</h3>
                      <p className="text-sm text-muted-foreground">
                        Upload a CSV file with multiple cases. Best for 10+ cases.
                      </p>
                    </div>
                  </Card>
                </div>
              )}

              {/* CSV Import Mode */}
              {importMode === 'csv' && (
                <BulkCSVUpload 
                  onCasesImported={handleCSVImport}
                  onCancel={() => setImportMode('select')}
                />
              )}

              {/* Manual Entry Mode */}
              {(importMode === 'manual' || cases.length > 0) && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold">Enter Case Information</h3>
                    <div className="flex gap-2">
                      {cases.length === 0 && (
                        <Button 
                          onClick={() => setImportMode('select')} 
                          variant="ghost" 
                          size="sm"
                        >
                          Change Mode
                        </Button>
                      )}
                      <Button onClick={addCase} variant="outline" size="sm">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Case
                      </Button>
                    </div>
                  </div>

                {cases.map((caseInfo, idx) => (
                  <Card key={caseInfo.tempId} className="p-4">
                    <div className="flex justify-between items-start mb-4">
                      <h4 className="font-medium">Case #{idx + 1}</h4>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeCase(caseInfo.tempId)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="space-y-4">
                      {/* Case & Judgment Info */}
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <div>
                          <Label>Case Number *</Label>
                          <Input
                            value={caseInfo.case_number}
                            onChange={(e) => updateCase(caseInfo.tempId, "case_number", e.target.value)}
                            required
                          />
                        </div>
                        <div>
                          <Label>Court *</Label>
                          <RolodexAutocomplete
                            type="court"
                            state={caseInfo.judgment_state}
                            placeholder="Search court..."
                            onSelect={(org: RolodexOrganization) => {
                              updateCase(caseInfo.tempId, "court_id", org.id);
                              updateCase(caseInfo.tempId, "court_name", org.display_name || org.legal_name);
                            }}
                            onCreateNew={(name: string) => {
                              setPendingCreateCourt(name);
                              setActiveCourtCaseId(caseInfo.tempId);
                              setShowQuickAddCourt(true);
                            }}
                          />
                          {caseInfo.court_name && (
                            <p className="text-xs text-muted-foreground mt-1">Selected: {caseInfo.court_name}</p>
                          )}
                        </div>
                        <div>
                          <Label>Judgment County *</Label>
                          <Input
                            value={caseInfo.judgment_county}
                            onChange={(e) => updateCase(caseInfo.tempId, "judgment_county", e.target.value)}
                            placeholder="County where judgment was entered"
                            required
                          />
                        </div>
                        <div>
                          <Label>Judgment Date *</Label>
                          <Input
                            type="date"
                            value={caseInfo.judgment_date}
                            onChange={(e) => updateCase(caseInfo.tempId, "judgment_date", e.target.value)}
                            required
                          />
                        </div>
                        <div>
                          <Label>Judgment Amount *</Label>
                          <Input
                            type="number"
                            value={caseInfo.original_judgment_amount}
                            onChange={(e) => updateCase(caseInfo.tempId, "original_judgment_amount", e.target.value)}
                            required
                          />
                        </div>
                        <div>
                          <Label>State *</Label>
                          <Input
                            value={caseInfo.judgment_state}
                            onChange={(e) => updateCase(caseInfo.tempId, "judgment_state", e.target.value)}
                            placeholder="e.g., WI"
                            required
                          />
                        </div>
                      </div>

                      {/* Debtor Name */}
                      <div>
                        <h5 className="text-sm font-medium mb-2">Debtor Name</h5>
                        <div className="grid grid-cols-3 gap-4">
                          <div>
                            <Label>First Name *</Label>
                            <Input
                              value={caseInfo.debtor_first_name}
                              onChange={(e) => updateCase(caseInfo.tempId, "debtor_first_name", e.target.value)}
                              required
                            />
                          </div>
                          <div>
                            <Label>Middle Name</Label>
                            <Input
                              value={caseInfo.debtor_middle_name}
                              onChange={(e) => updateCase(caseInfo.tempId, "debtor_middle_name", e.target.value)}
                            />
                          </div>
                          <div>
                            <Label>Last Name *</Label>
                            <Input
                              value={caseInfo.debtor_last_name}
                              onChange={(e) => updateCase(caseInfo.tempId, "debtor_last_name", e.target.value)}
                              required
                            />
                          </div>
                        </div>
                      </div>

                      {/* Contact Info */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Debtor Email</Label>
                          <Input
                            type="email"
                            value={caseInfo.debtor_email}
                            onChange={(e) => updateCase(caseInfo.tempId, "debtor_email", e.target.value)}
                          />
                        </div>
                        <div>
                          <Label>Debtor Phone</Label>
                          <Input
                            value={caseInfo.debtor_phone}
                            onChange={(e) => updateCase(caseInfo.tempId, "debtor_phone", e.target.value)}
                          />
                        </div>
                      </div>

                      {/* Last Known Address */}
                      <div className="border-t pt-4">
                        <h5 className="text-sm font-medium mb-2">Debtor's Last Known Address</h5>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="md:col-span-2">
                            <Label>Address Line 1</Label>
                            <Input
                              value={caseInfo.debtor_address_line1 || ""}
                              onChange={(e) => updateCase(caseInfo.tempId, "debtor_address_line1", e.target.value)}
                              placeholder="Street address"
                            />
                          </div>
                          <div className="md:col-span-2">
                            <Label>Address Line 2</Label>
                            <Input
                              value={caseInfo.debtor_address_line2 || ""}
                              onChange={(e) => updateCase(caseInfo.tempId, "debtor_address_line2", e.target.value)}
                              placeholder="Apt, Suite, Unit, etc."
                            />
                          </div>
                          <div>
                            <Label>City</Label>
                            <Input
                              value={caseInfo.debtor_city || ""}
                              onChange={(e) => updateCase(caseInfo.tempId, "debtor_city", e.target.value)}
                            />
                          </div>
                          <div>
                            <Label>Debtor County</Label>
                            <Input
                              value={caseInfo.debtor_county || ""}
                              onChange={(e) => updateCase(caseInfo.tempId, "debtor_county", e.target.value)}
                              placeholder="County where debtor lives"
                            />
                          </div>
                          <div>
                            <Label>State</Label>
                            <Input
                              value={caseInfo.debtor_state || ""}
                              onChange={(e) => updateCase(caseInfo.tempId, "debtor_state", e.target.value)}
                              placeholder="e.g., WI"
                              maxLength={2}
                            />
                          </div>
                          <div>
                            <Label>ZIP Code</Label>
                            <Input
                              value={caseInfo.debtor_zip_code || ""}
                              onChange={(e) => updateCase(caseInfo.tempId, "debtor_zip_code", e.target.value)}
                              placeholder="e.g., 54301"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Personal Identifiers */}
                      <div>
                        <h5 className="text-sm font-medium mb-2">Personal Identifiers</h5>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div>
                            <Label>Social Security Number</Label>
                            <SSNInput
                              value={caseInfo.debtor_ssn_full || ""}
                              onChange={(value) => updateCase(caseInfo.tempId, "debtor_ssn_full", value)}
                              placeholder="XXX-XX-XXXX"
                            />
                            <p className="text-xs text-muted-foreground mt-1">Full SSN</p>
                          </div>
                          <div>
                            <Label>Date of Birth</Label>
                            <Input
                              type="date"
                              value={caseInfo.debtor_dob || ""}
                              onChange={(e) => updateCase(caseInfo.tempId, "debtor_dob", e.target.value)}
                            />
                          </div>
                          <div>
                            <Label>Driver's License #</Label>
                            <Input
                              value={caseInfo.debtor_dl_number || ""}
                              onChange={(e) => updateCase(caseInfo.tempId, "debtor_dl_number", e.target.value)}
                            />
                          </div>
                          <div>
                            <Label>DL State</Label>
                            <Input
                              placeholder="e.g., WI"
                              maxLength={2}
                              value={caseInfo.debtor_dl_state || ""}
                              onChange={(e) => updateCase(caseInfo.tempId, "debtor_dl_state", e.target.value.toUpperCase())}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Personal Details & Family Info */}
                      <div>
                        <h5 className="text-sm font-medium mb-2">Personal Details & Family Information</h5>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div>
                            <Label>Approximate Age</Label>
                            <Input
                              type="number"
                              placeholder="If DOB unknown"
                              value={caseInfo.debtor_approximate_age || ""}
                              onChange={(e) => updateCase(caseInfo.tempId, "debtor_approximate_age", e.target.value)}
                            />
                          </div>
                          <div>
                            <Label>Gender</Label>
                            <select
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              value={caseInfo.debtor_gender || ""}
                              onChange={(e) => updateCase(caseInfo.tempId, "debtor_gender", e.target.value)}
                            >
                              <option value="">Select...</option>
                              <option value="male">Male</option>
                              <option value="female">Female</option>
                              <option value="unknown">Unknown</option>
                            </select>
                          </div>
                          <div>
                            <Label>Marital Status</Label>
                            <select
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              value={caseInfo.debtor_marital_status || ""}
                              onChange={(e) => updateCase(caseInfo.tempId, "debtor_marital_status", e.target.value)}
                            >
                              <option value="">Select...</option>
                              <option value="single">Single</option>
                              <option value="married">Married</option>
                              <option value="divorced">Divorced</option>
                              <option value="widowed">Widowed</option>
                              <option value="unknown">Unknown</option>
                            </select>
                          </div>
                          <div>
                            <Label>Known Aliases</Label>
                            <Input
                              placeholder="Comma separated"
                              value={caseInfo.debtor_aliases || ""}
                              onChange={(e) => updateCase(caseInfo.tempId, "debtor_aliases", e.target.value)}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Military Service */}
                      <div>
                        <h5 className="text-sm font-medium mb-2">Military Service</h5>
                        <div className="grid grid-cols-3 gap-4">
                          <div className="flex items-center space-x-2">
                            <Checkbox
                              id={`military-${caseInfo.tempId}`}
                              checked={caseInfo.is_military_service_member === true}
                              onCheckedChange={(checked) => updateCase(caseInfo.tempId, "is_military_service_member", checked === true)}
                            />
                            <Label htmlFor={`military-${caseInfo.tempId}`} className="font-normal">Active Military/Veteran</Label>
                          </div>
                          {caseInfo.is_military_service_member === true && (
                            <>
                              <div>
                                <Label>Branch</Label>
                                <Input
                                  placeholder="e.g., Army, Navy"
                                  value={caseInfo.military_branch || ""}
                                  onChange={(e) => updateCase(caseInfo.tempId, "military_branch", e.target.value)}
                                />
                              </div>
                              <div>
                                <Label>Military ID #</Label>
                                <Input
                                  value={caseInfo.military_id_number || ""}
                                  onChange={(e) => updateCase(caseInfo.tempId, "military_id_number", e.target.value)}
                                />
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                      
                      {/* Ultimate Debtor Questionnaire - collapsible per case */}
                      <div className="mt-4 border-t pt-4">
                        <Collapsible open={expandedQuestionnaires.has(caseInfo.tempId)}>
                          <CollapsibleTrigger 
                            onClick={() => toggleQuestionnaire(caseInfo.tempId)}
                            className="flex items-center gap-2 w-full py-2 px-3 bg-primary/10 rounded-md hover:bg-primary/20 transition-colors"
                          >
                            <span className="font-medium text-sm flex-1 text-left">
                              📋 Ultimate Debtor Intelligence Questionnaire
                            </span>
                            <span className="text-xs text-muted-foreground">
                              (Optional - improves AI accuracy)
                            </span>
                            <ChevronDown className={`h-4 w-4 transition-transform ${expandedQuestionnaires.has(caseInfo.tempId) ? 'rotate-180' : ''}`} />
                          </CollapsibleTrigger>
                          <CollapsibleContent className="pt-4">
                            <UltimateDebtorQuestionnaire
                              data={caseInfo.ultimateData}
                              onChange={(field, value) => updateUltimateData(caseInfo.tempId, field, value)}
                              compact={true}
                            />
                          </CollapsibleContent>
                        </Collapsible>
                      </div>
                      
                      {/* Per-Case Photo Upload */}
                      <div className="mt-4 border-t pt-4">
                        <div className="flex items-center gap-2 mb-3">
                          <Camera className="h-4 w-4" />
                          <span className="font-medium text-sm">Evidence Photos for This Case</span>
                          {caseInfo.photos.length > 0 && (
                            <span className="text-xs text-muted-foreground">({caseInfo.photos.length} uploaded)</span>
                          )}
                        </div>
                        <CategorizedPhotoUpload
                          photos={caseInfo.photos}
                          onPhotosChange={(photos) => updateCasePhotos(caseInfo.tempId, photos)}
                          maxPhotos={10}
                          compact={true}
                        />
                      </div>
                    </div>
                  </Card>
                ))}

                {cases.length === 0 && (
                  <div className="text-center py-12 border-2 border-dashed rounded-lg">
                    <p className="text-muted-foreground mb-4">No cases added yet</p>
                    <Button onClick={addCase}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Your First Case
                    </Button>
                  </div>
                )}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <Button
                  onClick={() => setStep(2)}
                  disabled={cases.length === 0}
                >
                  Next: Screening Questions
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold">Pre-Assignment Screening</h3>
              <p className="text-muted-foreground text-sm">
                Answer these questions about your batch. If an answer only applies to some cases, 
                select "Yes" then check which cases it applies to.
              </p>

              <div className="space-y-6">
                {SCREENING_QUESTIONS.map(q => (
                  <Card key={q.id} className="p-4">
                    <div className="space-y-3">
                      <p className="font-medium">{q.question}</p>
                      <div className="flex gap-4">
                        <Button
                          variant={screeningAnswers[q.id]?.answer === true ? "default" : "outline"}
                          size="sm"
                          onClick={() => handleScreeningAnswer(q.id, q.field, true)}
                        >
                          Yes
                        </Button>
                        <Button
                          variant={screeningAnswers[q.id]?.answer === false ? "default" : "outline"}
                          size="sm"
                          onClick={() => handleScreeningAnswer(q.id, q.field, false)}
                        >
                          No
                        </Button>
                      </div>
                      
                      {screeningAnswers[q.id]?.answer === true && cases.length > 1 && (
                        <div className="mt-4 pl-4 border-l-2">
                          <p className="text-sm text-muted-foreground mb-2">
                            Which cases does this apply to?
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {cases.map((c, idx) => (
                              <Button
                                key={c.tempId}
                                variant={screeningAnswers[q.id]?.appliesTo?.includes(c.tempId) ? "default" : "outline"}
                                size="sm"
                                onClick={() => toggleCaseForQuestion(q.id, c.tempId)}
                              >
                                Case #{idx + 1}
                              </Button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </Card>
                ))}
              </div>

              <div className="flex justify-between">
                <Button variant="outline" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button onClick={() => setStep(3)}>
                  Next: Upload Documents
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold">Upload Supporting Documents</h3>
              <p className="text-muted-foreground text-sm">
                Upload judgment copies, evidence, or any supporting documents for your batch.
              </p>

              <div 
                className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover:border-primary transition-colors"
                onClick={() => document.getElementById('batch-file-input')?.click()}
              >
                <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="font-medium">Click to upload documents</p>
                <p className="text-sm text-muted-foreground mt-1">PDF, JPG, PNG up to 10MB each</p>
                <input
                  id="batch-file-input"
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    setDocuments(prev => [...prev, ...files]);
                  }}
                />
              </div>

              {documents.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-medium">Uploaded Files:</h4>
                  {documents.map((doc, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-muted rounded">
                      <span className="text-sm">{doc.name}</span>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => setDocuments(documents.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <div className="bg-muted/50 rounded-lg p-4">
                <h4 className="font-medium mb-2">Batch Summary</h4>
                <p className="text-sm">Total Cases: {cases.length}</p>
                <p className="text-sm">Total Judgment Value: ${cases.reduce((sum, c) => sum + (parseFloat(c.original_judgment_amount) || 0), 0).toLocaleString()}</p>
                <p className="text-sm">Documents: {documents.length}</p>
              </div>

              <div className="flex justify-between">
                <Button variant="outline" onClick={() => setStep(2)}>
                  Back
                </Button>
                <Button onClick={handleSubmit} disabled={loading}>
                  {loading ? "Submitting..." : "Submit Batch"}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
