import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Building2, MapPin, Landmark, Home, User, Heart, Car, Share2, FileText, Briefcase } from "lucide-react";

type LeadType = "employment" | "address" | "bank" | "living_situation" | "social_profile" | "family" | "vehicle" | "property" | "legal_history" | "business" | "identity" | "contact";
type ValidSource = "manual_entry" | "manual_tlo" | "manual_work_number" | "manual_accurint" | "manual_thomas" | "osint_serp" | "client_submitted";

interface AddIntelligenceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseId: string;
  defaultLeadType?: LeadType;
  lockType?: boolean;
  onSuccess: () => void;
}

const typeLabels: Record<LeadType, { icon: any; label: string }> = {
  identity: { icon: User, label: "Identity/Alias" },
  contact: { icon: Share2, label: "Contact Info" },
  employment: { icon: Building2, label: "Employment" },
  address: { icon: MapPin, label: "Address" },
  bank: { icon: Landmark, label: "Bank Account" },
  living_situation: { icon: Home, label: "Living Situation" },
  social_profile: { icon: Share2, label: "Social Profile" },
  family: { icon: Heart, label: "Family/Marital" },
  vehicle: { icon: Car, label: "Vehicle" },
  property: { icon: Home, label: "Property" },
  legal_history: { icon: FileText, label: "Legal History" },
  business: { icon: Briefcase, label: "Business Info" },
};

export function AddIntelligenceDialog({
  open,
  onOpenChange,
  caseId,
  defaultLeadType = "employment",
  lockType = true,
  onSuccess,
}: AddIntelligenceDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [leadType, setLeadType] = useState<LeadType>(defaultLeadType);
  const [source, setSource] = useState<ValidSource>("manual_entry");
  const [confidence, setConfidence] = useState("0.85");
  const [notes, setNotes] = useState("");
  const [isCurrent, setIsCurrent] = useState(true);

  // Update leadType when defaultLeadType changes (dialog reopens with different type)
  useEffect(() => {
    if (open) {
      setLeadType(defaultLeadType);
    }
  }, [defaultLeadType, open]);

  // Employment fields
  const [employerName, setEmployerName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [employerAddress, setEmployerAddress] = useState("");
  const [employerPhone, setEmployerPhone] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Address fields
  const [address, setAddress] = useState("");
  const [county, setCounty] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [zipCode, setZipCode] = useState("");

  // Bank fields
  const [bankName, setBankName] = useState("");
  const [accountType, setAccountType] = useState("");
  const [accountLast4, setAccountLast4] = useState("");
  const [bankAddress, setBankAddress] = useState("");
  const [routingNumber, setRoutingNumber] = useState("");

  // Living situation fields
  const [situationType, setSituationType] = useState("owns");
  const [livingAddress, setLivingAddress] = useState("");
  const [propertyValue, setPropertyValue] = useState("");

  // Family fields
  const [maritalStatus, setMaritalStatus] = useState("");
  const [spouseName, setSpouseName] = useState("");
  const [knownAssociates, setKnownAssociates] = useState("");

  // Vehicle fields
  const [vehicleMake, setVehicleMake] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [vehicleYear, setVehicleYear] = useState("");
  const [vehicleColor, setVehicleColor] = useState("");
  const [licensePlate, setLicensePlate] = useState("");
  const [vin, setVin] = useState("");
  const [estimatedValue, setEstimatedValue] = useState("");

  // Property fields
  const [propertyAddress, setPropertyAddress] = useState("");
  const [propertyType, setPropertyType] = useState("residential");
  const [ownershipType, setOwnershipType] = useState("owned");
  const [assessedValue, setAssessedValue] = useState("");
  const [parcelNumber, setParcelNumber] = useState("");

  // Social profile fields
  const [platform, setPlatform] = useState("");
  const [username, setUsername] = useState("");
  const [profileUrl, setProfileUrl] = useState("");

  // Legal history fields
  const [caseType, setCaseType] = useState("");
  const [caseNumber, setCaseNumber] = useState("");
  const [courtName, setCourtName] = useState("");
  const [filingDate, setFilingDate] = useState("");
  const [outcome, setOutcome] = useState("");

  // Business fields
  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [registeredAgent, setRegisteredAgent] = useState("");
  const [sosNumber, setSosNumber] = useState("");
  const [businessState, setBusinessState] = useState("");
  const [officerName, setOfficerName] = useState("");
  const [officerTitle, setOfficerTitle] = useState("");

  // Identity fields
  const [aliasName, setAliasName] = useState("");
  const [aliasType, setAliasType] = useState("alias");
  const [dlNumber, setDlNumber] = useState("");
  const [dlState, setDlState] = useState("");

  // Contact fields
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [phoneType, setPhoneType] = useState("mobile");

  const resetForm = () => {
    setEmployerName("");
    setJobTitle("");
    setEmployerAddress("");
    setEmployerPhone("");
    setStartDate("");
    setEndDate("");
    setAddress("");
    setCounty("");
    setCity("");
    setState("");
    setZipCode("");
    setBankName("");
    setAccountType("");
    setAccountLast4("");
    setBankAddress("");
    setRoutingNumber("");
    setSituationType("owns");
    setLivingAddress("");
    setPropertyValue("");
    setMaritalStatus("");
    setSpouseName("");
    setKnownAssociates("");
    setVehicleMake("");
    setVehicleModel("");
    setVehicleYear("");
    setVehicleColor("");
    setLicensePlate("");
    setVin("");
    setEstimatedValue("");
    setPropertyAddress("");
    setPropertyType("residential");
    setOwnershipType("owned");
    setAssessedValue("");
    setParcelNumber("");
    setPlatform("");
    setUsername("");
    setProfileUrl("");
    setCaseType("");
    setCaseNumber("");
    setCourtName("");
    setFilingDate("");
    setOutcome("");
    setBusinessName("");
    setBusinessType("");
    setRegisteredAgent("");
    setSosNumber("");
    setBusinessState("");
    setOfficerName("");
    setOfficerTitle("");
    setAliasName("");
    setAliasType("alias");
    setDlNumber("");
    setDlState("");
    setContactEmail("");
    setContactPhone("");
    setPhoneType("mobile");
    setNotes("");
    setConfidence("0.85");
    setIsCurrent(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      let data: Record<string, any> = { is_current: isCurrent };

      switch (leadType) {
        case "employment":
          if (!employerName) {
            toast.error("Employer name is required");
            setIsLoading(false);
            return;
          }
          data = {
            ...data,
            employer_name: employerName,
            job_title: jobTitle || null,
            address: employerAddress || null,
            phone: employerPhone || null,
            start_date: startDate || null,
            end_date: endDate || null,
            reasoning: notes || "Manually entered",
          };
          break;

        case "address":
          if (!address && !city) {
            toast.error("Address or city is required");
            setIsLoading(false);
            return;
          }
          data = {
            ...data,
            address: address || `${city}, ${state} ${zipCode}`.trim(),
            address_type: isCurrent ? "current" : "previous",
            county: county || null,
            city: city || null,
            state: state || null,
            zip_code: zipCode || null,
            reasoning: notes || "Manually entered",
          };
          break;

        case "bank":
          if (!bankName) {
            toast.error("Bank name is required");
            setIsLoading(false);
            return;
          }
          data = {
            ...data,
            bank_name: bankName,
            account_type: accountType || null,
            account_last4: accountLast4 || null,
            bank_address: bankAddress || null,
            routing_number: routingNumber || null,
            reasoning: notes || "Manually entered",
          };
          break;

        case "living_situation":
          data = {
            ...data,
            situation_type: situationType,
            address: livingAddress || null,
            property_value: propertyValue ? Number(propertyValue) : null,
            reasoning: notes || "Manually entered",
          };
          break;

        case "family":
          data = {
            ...data,
            marital_status: maritalStatus || null,
            spouse_name: spouseName || null,
            known_associates: knownAssociates || null,
            reasoning: notes || "Manually entered",
          };
          break;

        case "vehicle":
          if (!vehicleMake && !vehicleModel) {
            toast.error("Vehicle make or model is required");
            setIsLoading(false);
            return;
          }
          data = {
            ...data,
            make: vehicleMake || null,
            model: vehicleModel || null,
            year: vehicleYear || null,
            color: vehicleColor || null,
            license_plate: licensePlate || null,
            vin: vin || null,
            estimated_value: estimatedValue ? Number(estimatedValue) : null,
            reasoning: notes || "Manually entered",
          };
          break;

        case "property":
          if (!propertyAddress) {
            toast.error("Property address is required");
            setIsLoading(false);
            return;
          }
          data = {
            ...data,
            address: propertyAddress,
            property_type: propertyType || null,
            ownership_type: ownershipType || null,
            assessed_value: assessedValue ? Number(assessedValue) : null,
            parcel_number: parcelNumber || null,
            reasoning: notes || "Manually entered",
          };
          break;

        case "social_profile":
          if (!platform && !username && !profileUrl) {
            toast.error("At least one field is required");
            setIsLoading(false);
            return;
          }
          data = {
            ...data,
            platform: platform || null,
            username: username || null,
            profile_url: profileUrl || null,
            reasoning: notes || "Manually entered",
          };
          break;

        case "legal_history":
          data = {
            ...data,
            case_type: caseType || null,
            case_number: caseNumber || null,
            court_name: courtName || null,
            filing_date: filingDate || null,
            outcome: outcome || null,
            reasoning: notes || "Manually entered",
          };
          break;

        case "business":
          if (!businessName) {
            toast.error("Business name is required");
            setIsLoading(false);
            return;
          }
          data = {
            ...data,
            business_name: businessName,
            business_type: businessType || null,
            registered_agent: registeredAgent || null,
            sos_number: sosNumber || null,
            state: businessState || null,
            officer_name: officerName || null,
            officer_title: officerTitle || null,
            reasoning: notes || "Manually entered",
          };
          break;

        case "identity":
          if (!aliasName && !dlNumber) {
            toast.error("Alias name or driver license is required");
            setIsLoading(false);
            return;
          }
          data = {
            ...data,
            name: aliasName || null,
            name_type: aliasType || null,
            dl_number: dlNumber || null,
            dl_state: dlState || null,
            reasoning: notes || "Manually entered",
          };
          break;

        case "contact":
          if (!contactEmail && !contactPhone) {
            toast.error("Email or phone is required");
            setIsLoading(false);
            return;
          }
          data = {
            ...data,
            email: contactEmail || null,
            phone: contactPhone || null,
            phone_type: phoneType || null,
            reasoning: notes || "Manually entered",
          };
          break;

        default:
          data = { ...data, notes: notes || "Manually entered" };
      }

      const confidenceScore = parseFloat(confidence);

      const { error } = await supabase
        .from("debtor_intelligence_leads")
        .insert({
          case_id: caseId,
          lead_type: leadType,
          source: source,
          confidence_score: confidenceScore,
          status: confidenceScore >= 0.85 ? "verified" : "pending",
          data: data,
        });

      if (error) throw error;

      // Log activity
      const { data: userData } = await supabase.auth.getUser();
      
      let description = `Added ${typeLabels[leadType]?.label || leadType}`;
      if (leadType === "employment") description += `: ${employerName}`;
      else if (leadType === "address") description += `: ${address || city}`;
      else if (leadType === "bank") description += `: ${bankName}`;
      else if (leadType === "vehicle") description += `: ${vehicleYear} ${vehicleMake} ${vehicleModel}`.trim();
      else if (leadType === "property") description += `: ${propertyAddress}`;
      else if (leadType === "social_profile") description += `: ${platform || username}`;
      else if (leadType === "identity") description += `: ${aliasName || dlNumber}`;
      else if (leadType === "contact") description += `: ${contactEmail || contactPhone}`;
      
      await supabase.from("case_activities").insert({
        case_id: caseId,
        activity_type: "research",
        description,
        performed_by: userData.user?.id || null,
        internal_only: false,
      });

      toast.success(`${typeLabels[leadType]?.label || leadType} added successfully`);
      resetForm();
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error("Error adding intelligence:", error);
      toast.error(error.message || "Failed to add entry");
    } finally {
      setIsLoading(false);
    }
  };

  const TypeInfo = typeLabels[leadType];
  const TypeIcon = TypeInfo?.icon || User;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-2 flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <TypeIcon className="h-5 w-5" />
            Add {TypeInfo?.label || leadType}
          </DialogTitle>
          <DialogDescription>
            Enter {TypeInfo?.label?.toLowerCase() || leadType} information below
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 min-h-0">
          <form id="add-intel-form" onSubmit={handleSubmit} className="space-y-4 pb-4">
            {/* Current/Past Toggle */}
            <div className="flex items-center space-x-2 p-3 bg-muted/50 rounded-lg">
              <Checkbox
                id="is_current"
                checked={isCurrent}
                onCheckedChange={(checked) => setIsCurrent(checked === true)}
              />
              <Label htmlFor="is_current" className="font-normal">
                This is <span className="font-semibold">{isCurrent ? "current" : "past/historical"}</span> information
              </Label>
            </div>

            {/* Type selector - only show if not locked */}
            {!lockType && (
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={leadType} onValueChange={(v) => setLeadType(v as LeadType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(typeLabels).map(([key, { icon: Icon, label }]) => (
                      <SelectItem key={key} value={key}>
                        <span className="flex items-center gap-2"><Icon className="h-4 w-4" /> {label}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Employment fields */}
            {leadType === "employment" && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Employer Name *</Label>
                  <Input value={employerName} onChange={(e) => setEmployerName(e.target.value)} placeholder="Company name" required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Job Title</Label>
                    <Input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Position" />
                  </div>
                  <div className="space-y-2">
                    <Label>Phone</Label>
                    <Input value={employerPhone} onChange={(e) => setEmployerPhone(e.target.value)} placeholder="(555) 123-4567" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Employer Address</Label>
                  <Input value={employerAddress} onChange={(e) => setEmployerAddress(e.target.value)} placeholder="Work location" />
                </div>
                {!isCurrent && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>Start Date</Label>
                      <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>End Date</Label>
                      <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Address fields */}
            {leadType === "address" && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Full Address</Label>
                  <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="123 Main St, City, State ZIP" />
                </div>
                <p className="text-xs text-muted-foreground">- OR enter separately -</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>City</Label>
                    <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" />
                  </div>
                  <div className="space-y-2">
                    <Label>State</Label>
                    <Input value={state} onChange={(e) => setState(e.target.value)} placeholder="MI" maxLength={2} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>ZIP Code</Label>
                    <Input value={zipCode} onChange={(e) => setZipCode(e.target.value)} placeholder="48XXX" />
                  </div>
                  <div className="space-y-2">
                    <Label>County</Label>
                    <Input value={county} onChange={(e) => setCounty(e.target.value)} placeholder="County name" />
                  </div>
                </div>
              </div>
            )}

            {/* Bank fields */}
            {leadType === "bank" && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Bank Name *</Label>
                  <Input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="Bank name" required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Account Type</Label>
                    <Select value={accountType} onValueChange={setAccountType}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="checking">Checking</SelectItem>
                        <SelectItem value="savings">Savings</SelectItem>
                        <SelectItem value="business">Business</SelectItem>
                        <SelectItem value="unknown">Unknown</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Last 4 of Account #</Label>
                    <Input value={accountLast4} onChange={(e) => setAccountLast4(e.target.value.slice(0, 4))} placeholder="1234" maxLength={4} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Branch Address</Label>
                  <Input value={bankAddress} onChange={(e) => setBankAddress(e.target.value)} placeholder="For levy service" />
                </div>
                <div className="space-y-2">
                  <Label>Routing Number</Label>
                  <Input value={routingNumber} onChange={(e) => setRoutingNumber(e.target.value)} placeholder="9 digits" maxLength={9} />
                </div>
              </div>
            )}

            {/* Living situation fields */}
            {leadType === "living_situation" && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Situation Type</Label>
                  <Select value={situationType} onValueChange={setSituationType}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="owns">Owns Home</SelectItem>
                      <SelectItem value="rents_home">Rents Home</SelectItem>
                      <SelectItem value="rents_apartment">Rents Apartment</SelectItem>
                      <SelectItem value="lives_with_family">Lives with Family</SelectItem>
                      <SelectItem value="out_of_state">Lives Out of State</SelectItem>
                      <SelectItem value="homeless">Homeless/Unknown</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Address</Label>
                  <Input value={livingAddress} onChange={(e) => setLivingAddress(e.target.value)} placeholder="Property address" />
                </div>
                {situationType === "owns" && (
                  <div className="space-y-2">
                    <Label>Estimated Value</Label>
                    <Input type="number" value={propertyValue} onChange={(e) => setPropertyValue(e.target.value)} placeholder="$0" />
                  </div>
                )}
              </div>
            )}

            {/* Family fields */}
            {leadType === "family" && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Marital Status</Label>
                  <Select value={maritalStatus} onValueChange={setMaritalStatus}>
                    <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="single">Single</SelectItem>
                      <SelectItem value="married">Married</SelectItem>
                      <SelectItem value="divorced">Divorced</SelectItem>
                      <SelectItem value="widowed">Widowed</SelectItem>
                      <SelectItem value="separated">Separated</SelectItem>
                      <SelectItem value="unknown">Unknown</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Spouse Name</Label>
                  <Input value={spouseName} onChange={(e) => setSpouseName(e.target.value)} placeholder="Spouse's full name" />
                </div>
                <div className="space-y-2">
                  <Label>Known Associates</Label>
                  <Textarea value={knownAssociates} onChange={(e) => setKnownAssociates(e.target.value)} placeholder="Family members, business partners, etc." rows={2} />
                </div>
              </div>
            )}

            {/* Vehicle fields */}
            {leadType === "vehicle" && (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-2">
                    <Label>Year</Label>
                    <Input value={vehicleYear} onChange={(e) => setVehicleYear(e.target.value)} placeholder="2020" maxLength={4} />
                  </div>
                  <div className="space-y-2">
                    <Label>Make *</Label>
                    <Input value={vehicleMake} onChange={(e) => setVehicleMake(e.target.value)} placeholder="Ford" />
                  </div>
                  <div className="space-y-2">
                    <Label>Model *</Label>
                    <Input value={vehicleModel} onChange={(e) => setVehicleModel(e.target.value)} placeholder="F-150" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Color</Label>
                    <Input value={vehicleColor} onChange={(e) => setVehicleColor(e.target.value)} placeholder="Blue" />
                  </div>
                  <div className="space-y-2">
                    <Label>License Plate</Label>
                    <Input value={licensePlate} onChange={(e) => setLicensePlate(e.target.value)} placeholder="ABC1234" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>VIN</Label>
                  <Input value={vin} onChange={(e) => setVin(e.target.value)} placeholder="17 character VIN" maxLength={17} />
                </div>
                <div className="space-y-2">
                  <Label>Estimated Value</Label>
                  <Input type="number" value={estimatedValue} onChange={(e) => setEstimatedValue(e.target.value)} placeholder="$0" />
                </div>
              </div>
            )}

            {/* Property fields */}
            {leadType === "property" && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Property Address *</Label>
                  <Input value={propertyAddress} onChange={(e) => setPropertyAddress(e.target.value)} placeholder="123 Main St, City, State ZIP" required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Property Type</Label>
                    <Select value={propertyType} onValueChange={setPropertyType}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="residential">Residential</SelectItem>
                        <SelectItem value="commercial">Commercial</SelectItem>
                        <SelectItem value="land">Vacant Land</SelectItem>
                        <SelectItem value="rental">Rental Property</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Ownership</Label>
                    <Select value={ownershipType} onValueChange={setOwnershipType}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="owned">Owned</SelectItem>
                        <SelectItem value="joint">Joint Ownership</SelectItem>
                        <SelectItem value="trust">In Trust</SelectItem>
                        <SelectItem value="unknown">Unknown</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Assessed Value</Label>
                    <Input type="number" value={assessedValue} onChange={(e) => setAssessedValue(e.target.value)} placeholder="$0" />
                  </div>
                  <div className="space-y-2">
                    <Label>Parcel Number</Label>
                    <Input value={parcelNumber} onChange={(e) => setParcelNumber(e.target.value)} placeholder="Parcel ID" />
                  </div>
                </div>
              </div>
            )}

            {/* Social profile fields */}
            {leadType === "social_profile" && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Platform</Label>
                  <Select value={platform} onValueChange={setPlatform}>
                    <SelectTrigger><SelectValue placeholder="Select platform" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="facebook">Facebook</SelectItem>
                      <SelectItem value="linkedin">LinkedIn</SelectItem>
                      <SelectItem value="instagram">Instagram</SelectItem>
                      <SelectItem value="twitter">Twitter/X</SelectItem>
                      <SelectItem value="tiktok">TikTok</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Username</Label>
                  <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="@username" />
                </div>
                <div className="space-y-2">
                  <Label>Profile URL</Label>
                  <Input value={profileUrl} onChange={(e) => setProfileUrl(e.target.value)} placeholder="https://..." />
                </div>
              </div>
            )}

            {/* Legal history fields */}
            {leadType === "legal_history" && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Case Type</Label>
                  <Select value={caseType} onValueChange={setCaseType}>
                    <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bankruptcy">Bankruptcy</SelectItem>
                      <SelectItem value="divorce">Divorce</SelectItem>
                      <SelectItem value="civil_judgment">Civil Judgment</SelectItem>
                      <SelectItem value="criminal">Criminal</SelectItem>
                      <SelectItem value="eviction">Eviction</SelectItem>
                      <SelectItem value="liens">Liens/UCC</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Case Number</Label>
                    <Input value={caseNumber} onChange={(e) => setCaseNumber(e.target.value)} placeholder="Case #" />
                  </div>
                  <div className="space-y-2">
                    <Label>Filing Date</Label>
                    <Input type="date" value={filingDate} onChange={(e) => setFilingDate(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Court Name</Label>
                  <Input value={courtName} onChange={(e) => setCourtName(e.target.value)} placeholder="Court name" />
                </div>
                <div className="space-y-2">
                  <Label>Outcome/Status</Label>
                  <Input value={outcome} onChange={(e) => setOutcome(e.target.value)} placeholder="Dismissed, Settled, etc." />
                </div>
              </div>
            )}

            {/* Business fields */}
            {leadType === "business" && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Business Name *</Label>
                  <Input value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Company or DBA name" required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Business Type</Label>
                    <Select value={businessType} onValueChange={setBusinessType}>
                      <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="llc">LLC</SelectItem>
                        <SelectItem value="corporation">Corporation</SelectItem>
                        <SelectItem value="sole_proprietorship">Sole Proprietorship</SelectItem>
                        <SelectItem value="partnership">Partnership</SelectItem>
                        <SelectItem value="nonprofit">Nonprofit</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>State of Registration</Label>
                    <Input value={businessState} onChange={(e) => setBusinessState(e.target.value)} placeholder="MI" maxLength={2} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>SOS / File Number</Label>
                    <Input value={sosNumber} onChange={(e) => setSosNumber(e.target.value)} placeholder="State filing #" />
                  </div>
                  <div className="space-y-2">
                    <Label>Registered Agent</Label>
                    <Input value={registeredAgent} onChange={(e) => setRegisteredAgent(e.target.value)} placeholder="Agent name" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Officer/Director Name</Label>
                    <Input value={officerName} onChange={(e) => setOfficerName(e.target.value)} placeholder="Name" />
                  </div>
                  <div className="space-y-2">
                    <Label>Title</Label>
                    <Input value={officerTitle} onChange={(e) => setOfficerTitle(e.target.value)} placeholder="CEO, Director, etc." />
                  </div>
                </div>
              </div>
            )}

            {/* Identity fields */}
            {leadType === "identity" && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Name Type</Label>
                  <Select value={aliasType} onValueChange={setAliasType}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="alias">Alias / AKA</SelectItem>
                      <SelectItem value="maiden_name">Maiden Name</SelectItem>
                      <SelectItem value="former_name">Former Name</SelectItem>
                      <SelectItem value="nickname">Nickname</SelectItem>
                      <SelectItem value="stage_name">Stage/Professional Name</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input value={aliasName} onChange={(e) => setAliasName(e.target.value)} placeholder="Enter name or alias" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Driver's License #</Label>
                    <Input value={dlNumber} onChange={(e) => setDlNumber(e.target.value)} placeholder="License number" />
                  </div>
                  <div className="space-y-2">
                    <Label>DL State</Label>
                    <Input value={dlState} onChange={(e) => setDlState(e.target.value)} placeholder="MI" maxLength={2} />
                  </div>
                </div>
              </div>
            )}

            {/* Contact fields */}
            {leadType === "contact" && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Email Address</Label>
                  <Input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="email@example.com" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Phone Number</Label>
                    <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="(555) 123-4567" />
                  </div>
                  <div className="space-y-2">
                    <Label>Phone Type</Label>
                    <Select value={phoneType} onValueChange={setPhoneType}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mobile">Mobile</SelectItem>
                        <SelectItem value="landline">Landline</SelectItem>
                        <SelectItem value="work">Work</SelectItem>
                        <SelectItem value="voip">VOIP</SelectItem>
                        <SelectItem value="unknown">Unknown</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            )}

            {/* Notes - always show */}
            <div className="space-y-2">
              <Label>Notes / Evidence</Label>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Supporting details, source references..." rows={2} />
            </div>

            {/* Source selector - only show if not locked (for advanced users) */}
            {!lockType && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Confidence</Label>
                  <Select value={confidence} onValueChange={setConfidence}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0.95">95% - Verified</SelectItem>
                      <SelectItem value="0.85">85% - High</SelectItem>
                      <SelectItem value="0.70">70% - Medium</SelectItem>
                      <SelectItem value="0.50">50% - Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Source</Label>
                  <Select value={source} onValueChange={(v) => setSource(v as ValidSource)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="manual_entry">Manual Entry</SelectItem>
                      <SelectItem value="manual_tlo">TLO Report</SelectItem>
                      <SelectItem value="manual_work_number">Work Number</SelectItem>
                      <SelectItem value="manual_accurint">Accurint</SelectItem>
                      <SelectItem value="osint_serp">Public Records</SelectItem>
                      <SelectItem value="client_submitted">Client</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </form>
        </div>

        <DialogFooter className="px-6 py-4 border-t">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="add-intel-form" disabled={isLoading}>
            {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Adding...</> : "Add Entry"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
