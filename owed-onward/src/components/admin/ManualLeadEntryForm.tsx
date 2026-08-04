import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Plus, Building2, MapPin, Landmark, User } from "lucide-react";

interface ManualLeadEntryFormProps {
  caseId: string;
  onSuccess: () => void;
}

type LeadType = "employment" | "address" | "bank" | "social_profile";

// Valid source values per database constraint
type ValidSource = "manual_tlo" | "manual_work_number" | "manual_accurint" | "manual_thomas" | "osint_serp" | "client_submitted";

export function ManualLeadEntryForm({ caseId, onSuccess }: ManualLeadEntryFormProps) {
  const [leadType, setLeadType] = useState<LeadType>("employment");
  const [isLoading, setIsLoading] = useState(false);
  
  // Employment fields
  const [employerName, setEmployerName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [employerAddress, setEmployerAddress] = useState("");
  const [employerPhone, setEmployerPhone] = useState("");
  
  // Address fields
  const [address, setAddress] = useState("");
  const [addressType, setAddressType] = useState("current");
  
  // Bank fields
  const [bankName, setBankName] = useState("");
  const [accountType, setAccountType] = useState("");
  const [accountLast4, setAccountLast4] = useState("");
  const [bankAddress, setBankAddress] = useState("");
  
  // Social fields
  const [platform, setPlatform] = useState("");
  const [profileUrl, setProfileUrl] = useState("");
  
  // Common fields - using valid source values per database constraint
  const [source, setSource] = useState<ValidSource>("manual_tlo");
  const [notes, setNotes] = useState("");
  const [confidence, setConfidence] = useState("0.85");

  const resetForm = () => {
    setEmployerName("");
    setJobTitle("");
    setEmployerAddress("");
    setEmployerPhone("");
    setAddress("");
    setAddressType("current");
    setBankName("");
    setAccountType("");
    setAccountLast4("");
    setBankAddress("");
    setPlatform("");
    setProfileUrl("");
    setNotes("");
    setConfidence("0.85");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      let data: Record<string, any> = {};
      let sourceUrl: string | null = null;

      switch (leadType) {
        case "employment":
          if (!employerName) {
            toast.error("Employer name is required");
            setIsLoading(false);
            return;
          }
          data = {
            employer_name: employerName,
            job_title: jobTitle || null,
            address: employerAddress || null,
            phone: employerPhone || null,
            reasoning: notes || "Manually entered lead",
          };
          break;
          
        case "address":
          if (!address) {
            toast.error("Address is required");
            setIsLoading(false);
            return;
          }
          data = {
            address: address,
            address_type: addressType,
            reasoning: notes || "Manually entered lead",
          };
          break;
          
        case "bank":
          if (!bankName) {
            toast.error("Bank name is required");
            setIsLoading(false);
            return;
          }
          data = {
            bank_name: bankName,
            account_type: accountType || null,
            account_last4: accountLast4 || null,
            bank_address: bankAddress || null,
            reasoning: notes || "Manually entered lead",
          };
          break;
          
        case "social_profile":
          if (!platform || !profileUrl) {
            toast.error("Platform and profile URL are required");
            setIsLoading(false);
            return;
          }
          data = {
            platform: platform,
            extracted_info: { other_details: notes },
            reasoning: notes || "Manually entered lead",
          };
          sourceUrl = profileUrl;
          break;
      }

      const confidenceScore = parseFloat(confidence);
      
      const { error } = await supabase
        .from("debtor_intelligence_leads")
        .insert({
          case_id: caseId,
          lead_type: leadType,
          source: source,
          source_url: sourceUrl,
          confidence_score: confidenceScore,
          status: confidenceScore >= 0.85 ? "verified" : "pending",
          data: data,
        });

      if (error) throw error;

      // Log activity
      const { data: { user } } = await supabase.auth.getUser();
      await supabase.from("case_activities").insert({
        case_id: caseId,
        activity_type: "research",
        description: `Manual lead entry: ${leadType} - ${leadType === "employment" ? employerName : leadType === "address" ? address : leadType === "bank" ? bankName : platform}`,
        performed_by: user?.id || null,
        internal_only: false,
      });

      toast.success("Lead added successfully");
      resetForm();
      onSuccess();
    } catch (error: any) {
      console.error("Error adding lead:", error);
      toast.error(error.message || "Failed to add lead");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Plus className="h-5 w-5" />
          Add Lead Manually
        </CardTitle>
        <CardDescription>
          Enter information you found through your own research or paid services
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Lead Type</Label>
              <Select value={leadType} onValueChange={(v) => setLeadType(v as LeadType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="employment">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4" />
                      Employment
                    </div>
                  </SelectItem>
                  <SelectItem value="address">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4" />
                      Address
                    </div>
                  </SelectItem>
                  <SelectItem value="bank">
                    <div className="flex items-center gap-2">
                      <Landmark className="h-4 w-4" />
                      Bank Account
                    </div>
                  </SelectItem>
                  <SelectItem value="social_profile">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      Social Profile
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Confidence Level</Label>
              <Select value={confidence} onValueChange={setConfidence}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0.95">95% - Verified (from official source)</SelectItem>
                  <SelectItem value="0.85">85% - High (multiple sources confirm)</SelectItem>
                  <SelectItem value="0.70">70% - Medium (single reliable source)</SelectItem>
                  <SelectItem value="0.50">50% - Low (needs verification)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Employment fields */}
          {leadType === "employment" && (
            <div className="space-y-4">
              <div>
                <Label>Employer Name *</Label>
                <Input
                  value={employerName}
                  onChange={(e) => setEmployerName(e.target.value)}
                  placeholder="Company name"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Job Title</Label>
                  <Input
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="Position/title"
                  />
                </div>
                <div>
                  <Label>Employer Phone</Label>
                  <Input
                    value={employerPhone}
                    onChange={(e) => setEmployerPhone(e.target.value)}
                    placeholder="(555) 123-4567"
                  />
                </div>
              </div>
              <div>
                <Label>Employer Address</Label>
                <Input
                  value={employerAddress}
                  onChange={(e) => setEmployerAddress(e.target.value)}
                  placeholder="Work location address"
                />
              </div>
            </div>
          )}

          {/* Address fields */}
          {leadType === "address" && (
            <div className="space-y-4">
              <div>
                <Label>Full Address *</Label>
                <Input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="123 Main St, City, State ZIP"
                  required
                />
              </div>
              <div>
                <Label>Address Type</Label>
                <Select value={addressType} onValueChange={setAddressType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="current">Current Residence</SelectItem>
                    <SelectItem value="previous">Previous Address</SelectItem>
                    <SelectItem value="property">Property Owned</SelectItem>
                    <SelectItem value="business">Business Address</SelectItem>
                    <SelectItem value="mailing">Mailing Address</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* Bank fields */}
          {leadType === "bank" && (
            <div className="space-y-4">
              <div>
                <Label>Bank Name *</Label>
                <Input
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="Bank name"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Account Type</Label>
                  <Select value={accountType} onValueChange={setAccountType}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="checking">Checking</SelectItem>
                      <SelectItem value="savings">Savings</SelectItem>
                      <SelectItem value="business">Business</SelectItem>
                      <SelectItem value="unknown">Unknown</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Last 4 of Account #</Label>
                  <Input
                    value={accountLast4}
                    onChange={(e) => setAccountLast4(e.target.value.slice(0, 4))}
                    placeholder="1234"
                    maxLength={4}
                  />
                </div>
              </div>
              <div>
                <Label>Bank Branch Address</Label>
                <Input
                  value={bankAddress}
                  onChange={(e) => setBankAddress(e.target.value)}
                  placeholder="Branch address for levy service"
                />
              </div>
            </div>
          )}

          {/* Social profile fields */}
          {leadType === "social_profile" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Platform *</Label>
                  <Select value={platform} onValueChange={setPlatform}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select platform" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="linkedin">LinkedIn</SelectItem>
                      <SelectItem value="facebook">Facebook</SelectItem>
                      <SelectItem value="instagram">Instagram</SelectItem>
                      <SelectItem value="twitter">Twitter/X</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Profile URL *</Label>
                  <Input
                    value={profileUrl}
                    onChange={(e) => setProfileUrl(e.target.value)}
                    placeholder="https://..."
                    type="url"
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {/* Common fields - using valid source values */}
          <div>
            <Label>Data Source</Label>
            <Select value={source} onValueChange={(v) => setSource(v as ValidSource)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="manual_tlo">TLO Report</SelectItem>
                <SelectItem value="manual_work_number">Work Number</SelectItem>
                <SelectItem value="manual_accurint">Accurint</SelectItem>
                <SelectItem value="manual_thomas">LexisNexis / Thomas</SelectItem>
                <SelectItem value="osint_serp">Public Records / OSINT</SelectItem>
                <SelectItem value="client_submitted">Client Provided</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Notes / Evidence</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Where did you find this? Any supporting details..."
              rows={3}
            />
          </div>

          <Button type="submit" disabled={isLoading} className="w-full">
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Adding Lead...
              </>
            ) : (
              <>
                <Plus className="mr-2 h-4 w-4" />
                Add Lead
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}