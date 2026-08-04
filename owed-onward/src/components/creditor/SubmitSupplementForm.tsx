import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Send } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface SubmitSupplementFormProps {
  caseId: string;
  onSubmit: () => void;
}

const SUPPLEMENT_TYPES = [
  { value: "address_change", label: "New Address Information" },
  { value: "employment_info", label: "Employment Information" },
  { value: "new_asset_info", label: "Asset Information" },
  { value: "contact_update", label: "Contact Information Update" },
  { value: "debtor_info_update", label: "Other Debtor Information" },
  { value: "other", label: "Other" },
];

export function SubmitSupplementForm({ caseId, onSubmit }: SubmitSupplementFormProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    supplement_type: "",
    title: "",
    description: "",
    // Dynamic fields based on type
    employer_name: "",
    employer_address: "",
    new_address: "",
    new_city: "",
    new_state: "",
    new_zip: "",
    new_phone: "",
    new_email: "",
    asset_description: "",
  });

  const handleSubmit = async () => {
    if (!formData.supplement_type || !formData.title) {
      toast.error("Please fill in required fields");
      return;
    }

    setSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Build data object based on type
      const data: Record<string, string> = {};
      if (formData.supplement_type === "employment_info") {
        if (formData.employer_name) data.employer_name = formData.employer_name;
        if (formData.employer_address) data.employer_address = formData.employer_address;
      } else if (formData.supplement_type === "address_change") {
        if (formData.new_address) data.address = formData.new_address;
        if (formData.new_city) data.city = formData.new_city;
        if (formData.new_state) data.state = formData.new_state;
        if (formData.new_zip) data.zip = formData.new_zip;
      } else if (formData.supplement_type === "contact_update") {
        if (formData.new_phone) data.phone = formData.new_phone;
        if (formData.new_email) data.email = formData.new_email;
      } else if (formData.supplement_type === "new_asset_info") {
        if (formData.asset_description) data.asset_description = formData.asset_description;
      }

      const { error } = await supabase.from("case_supplements").insert({
        case_id: caseId,
        submitted_by: user.id,
        supplement_type: formData.supplement_type,
        title: formData.title,
        description: formData.description || null,
        data: Object.keys(data).length > 0 ? data : null,
        status: "pending",
      });

      if (error) throw error;

      // Log activity
      await supabase.from("case_activities").insert({
        case_id: caseId,
        activity_type: "SupplementSubmitted",
        description: `Creditor submitted additional information: ${formData.title}`,
        performed_by: user.id,
        internal_only: false,
      });

      toast.success("Update submitted for review");
      setFormData({
        supplement_type: "",
        title: "",
        description: "",
        employer_name: "",
        employer_address: "",
        new_address: "",
        new_city: "",
        new_state: "",
        new_zip: "",
        new_phone: "",
        new_email: "",
        asset_description: "",
      });
      setIsOpen(false);
      onSubmit();
    } catch (error: any) {
      console.error("Error submitting supplement:", error);
      toast.error(error.message || "Failed to submit update");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card>
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-muted/50">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Plus className="h-5 w-5" />
                  Submit Additional Information
                </CardTitle>
                <CardDescription>
                  Have new information about the debtor? Submit it for review.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="supplement_type">Type of Information *</Label>
                <Select
                  value={formData.supplement_type}
                  onValueChange={(value) => setFormData({ ...formData, supplement_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {SUPPLEMENT_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="title">Title/Summary *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., New employer found"
                />
              </div>
            </div>

            {/* Dynamic fields based on type */}
            {formData.supplement_type === "employment_info" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                <div>
                  <Label htmlFor="employer_name">Employer Name</Label>
                  <Input
                    id="employer_name"
                    value={formData.employer_name}
                    onChange={(e) => setFormData({ ...formData, employer_name: e.target.value })}
                    placeholder="Company name"
                  />
                </div>
                <div>
                  <Label htmlFor="employer_address">Employer Address</Label>
                  <Input
                    id="employer_address"
                    value={formData.employer_address}
                    onChange={(e) => setFormData({ ...formData, employer_address: e.target.value })}
                    placeholder="Full address"
                  />
                </div>
              </div>
            )}

            {formData.supplement_type === "address_change" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                <div className="col-span-2">
                  <Label htmlFor="new_address">New Address</Label>
                  <Input
                    id="new_address"
                    value={formData.new_address}
                    onChange={(e) => setFormData({ ...formData, new_address: e.target.value })}
                    placeholder="Street address"
                  />
                </div>
                <div>
                  <Label htmlFor="new_city">City</Label>
                  <Input
                    id="new_city"
                    value={formData.new_city}
                    onChange={(e) => setFormData({ ...formData, new_city: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="new_state">State</Label>
                  <Input
                    id="new_state"
                    value={formData.new_state}
                    onChange={(e) => setFormData({ ...formData, new_state: e.target.value })}
                    placeholder="e.g., MI"
                    maxLength={2}
                  />
                </div>
                <div>
                  <Label htmlFor="new_zip">ZIP Code</Label>
                  <Input
                    id="new_zip"
                    value={formData.new_zip}
                    onChange={(e) => setFormData({ ...formData, new_zip: e.target.value })}
                  />
                </div>
              </div>
            )}

            {formData.supplement_type === "contact_update" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                <div>
                  <Label htmlFor="new_phone">New Phone Number</Label>
                  <Input
                    id="new_phone"
                    value={formData.new_phone}
                    onChange={(e) => setFormData({ ...formData, new_phone: e.target.value })}
                    placeholder="(555) 555-5555"
                  />
                </div>
                <div>
                  <Label htmlFor="new_email">New Email</Label>
                  <Input
                    id="new_email"
                    type="email"
                    value={formData.new_email}
                    onChange={(e) => setFormData({ ...formData, new_email: e.target.value })}
                    placeholder="email@example.com"
                  />
                </div>
              </div>
            )}

            {formData.supplement_type === "new_asset_info" && (
              <div className="p-4 bg-muted/50 rounded-lg">
                <Label htmlFor="asset_description">Asset Description</Label>
                <Textarea
                  id="asset_description"
                  value={formData.asset_description}
                  onChange={(e) => setFormData({ ...formData, asset_description: e.target.value })}
                  placeholder="Describe the asset (e.g., vehicle make/model, property address, bank name)"
                  rows={3}
                />
              </div>
            )}

            <div>
              <Label htmlFor="description">Additional Details</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Provide any additional context or explanation..."
                rows={3}
              />
            </div>

            <div className="flex justify-end">
              <Button onClick={handleSubmit} disabled={submitting}>
                <Send className="h-4 w-4 mr-2" />
                {submitting ? "Submitting..." : "Submit for Review"}
              </Button>
            </div>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
