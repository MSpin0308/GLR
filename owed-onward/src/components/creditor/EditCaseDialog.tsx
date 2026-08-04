import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface CaseData {
  id: string;
  debtor_name: string;
  debtor_email?: string;
  debtor_phone?: string;
  debtor_address_line1?: string;
  debtor_address_line2?: string;
  debtor_city?: string;
  debtor_state?: string;
  debtor_zip_code?: string;
  original_judgment_amount: number;
  judgment_date: string;
  judgment_state: string;
  court_name?: string;
  court_case_number?: string;
  has_original_judgment_copy?: boolean;
  previously_assigned?: boolean;
  is_default_judgment?: boolean;
  has_received_payments?: boolean;
  payments_received_amount?: number;
  has_bankruptcy_filing?: boolean;
  debtor_moved_out_of_country?: boolean;
  debtor_age_or_status?: string;
  attorney_represented?: boolean;
  judgment_against_business?: boolean;
  screening_notes?: string;
}

interface EditCaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseData: CaseData;
  onSave: () => void;
}

const US_STATES = ["AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA", "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ", "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY"];

export function EditCaseDialog({ open, onOpenChange, caseData, onSave }: EditCaseDialogProps) {
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    // Debtor Info
    debtor_name: caseData.debtor_name || "",
    debtor_email: caseData.debtor_email || "",
    debtor_phone: caseData.debtor_phone || "",
    debtor_address_line1: caseData.debtor_address_line1 || "",
    debtor_address_line2: caseData.debtor_address_line2 || "",
    debtor_city: caseData.debtor_city || "",
    debtor_state: caseData.debtor_state || "",
    debtor_zip_code: caseData.debtor_zip_code || "",
    // Judgment
    original_judgment_amount: caseData.original_judgment_amount,
    judgment_date: caseData.judgment_date?.split("T")[0] || "",
    judgment_state: caseData.judgment_state || "",
    court_name: caseData.court_name || "",
    court_case_number: caseData.court_case_number || "",
    // Pre-screening
    has_original_judgment_copy: caseData.has_original_judgment_copy ?? false,
    previously_assigned: caseData.previously_assigned ?? false,
    is_default_judgment: caseData.is_default_judgment ?? false,
    has_received_payments: caseData.has_received_payments ?? false,
    payments_received_amount: caseData.payments_received_amount || 0,
    has_bankruptcy_filing: caseData.has_bankruptcy_filing ?? false,
    debtor_moved_out_of_country: caseData.debtor_moved_out_of_country ?? false,
    debtor_age_or_status: caseData.debtor_age_or_status || "",
    attorney_represented: caseData.attorney_represented ?? false,
    judgment_against_business: caseData.judgment_against_business ?? false,
    screening_notes: caseData.screening_notes || "",
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Build the update object with only changed fields
      const updates: Record<string, any> = {};
      const changes: string[] = [];

      // Compare and add changed fields
      if (formData.debtor_name !== caseData.debtor_name) {
        updates.debtor_name = formData.debtor_name;
        changes.push("debtor name");
      }
      if (formData.debtor_email !== (caseData.debtor_email || "")) {
        updates.debtor_email = formData.debtor_email || null;
        changes.push("debtor email");
      }
      if (formData.debtor_phone !== (caseData.debtor_phone || "")) {
        updates.debtor_phone = formData.debtor_phone || null;
        changes.push("debtor phone");
      }
      if (formData.debtor_address_line1 !== (caseData.debtor_address_line1 || "")) {
        updates.debtor_address_line1 = formData.debtor_address_line1 || null;
        changes.push("debtor address");
      }
      if (formData.debtor_address_line2 !== (caseData.debtor_address_line2 || "")) {
        updates.debtor_address_line2 = formData.debtor_address_line2 || null;
      }
      if (formData.debtor_city !== (caseData.debtor_city || "")) {
        updates.debtor_city = formData.debtor_city || null;
      }
      if (formData.debtor_state !== (caseData.debtor_state || "")) {
        updates.debtor_state = formData.debtor_state || null;
      }
      if (formData.debtor_zip_code !== (caseData.debtor_zip_code || "")) {
        updates.debtor_zip_code = formData.debtor_zip_code || null;
      }
      if (formData.original_judgment_amount !== caseData.original_judgment_amount) {
        updates.original_judgment_amount = formData.original_judgment_amount;
        changes.push("judgment amount");
      }
      if (formData.court_name !== (caseData.court_name || "")) {
        updates.court_name = formData.court_name || null;
        changes.push("court name");
      }
      if (formData.court_case_number !== (caseData.court_case_number || "")) {
        updates.court_case_number = formData.court_case_number || null;
        changes.push("court case number");
      }
      if (formData.screening_notes !== (caseData.screening_notes || "")) {
        updates.screening_notes = formData.screening_notes || null;
        changes.push("screening notes");
      }
      // Boolean fields
      if (formData.has_original_judgment_copy !== caseData.has_original_judgment_copy) {
        updates.has_original_judgment_copy = formData.has_original_judgment_copy;
        changes.push("judgment copy status");
      }
      if (formData.previously_assigned !== caseData.previously_assigned) {
        updates.previously_assigned = formData.previously_assigned;
        changes.push("previous assignment status");
      }
      if (formData.has_bankruptcy_filing !== caseData.has_bankruptcy_filing) {
        updates.has_bankruptcy_filing = formData.has_bankruptcy_filing;
        changes.push("bankruptcy filing status");
      }

      if (Object.keys(updates).length === 0) {
        toast.info("No changes to save");
        onOpenChange(false);
        return;
      }

      // Update the case
      const { error } = await supabase
        .from("cases")
        .update(updates)
        .eq("id", caseData.id);

      if (error) throw error;

      // Log activity
      await supabase.from("case_activities").insert({
        case_id: caseData.id,
        activity_type: "CaseEdited",
        description: `Creditor updated case: ${changes.join(", ")}`,
        performed_by: user.id,
        internal_only: false,
      });

      toast.success("Case updated successfully");
      onSave();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error updating case:", error);
      toast.error(error.message || "Failed to update case");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Case Details</DialogTitle>
          <DialogDescription>
            Update the case information. Changes will be logged and visible to staff.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="debtor" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="debtor">Debtor Info</TabsTrigger>
            <TabsTrigger value="judgment">Judgment</TabsTrigger>
            <TabsTrigger value="screening">Screening</TabsTrigger>
          </TabsList>

          <TabsContent value="debtor" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label htmlFor="debtor_name">Debtor Name *</Label>
                <Input
                  id="debtor_name"
                  value={formData.debtor_name}
                  onChange={(e) => setFormData({ ...formData, debtor_name: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="debtor_email">Email</Label>
                <Input
                  id="debtor_email"
                  type="email"
                  value={formData.debtor_email}
                  onChange={(e) => setFormData({ ...formData, debtor_email: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="debtor_phone">Phone</Label>
                <Input
                  id="debtor_phone"
                  value={formData.debtor_phone}
                  onChange={(e) => setFormData({ ...formData, debtor_phone: e.target.value })}
                />
              </div>
              <div className="col-span-2">
                <Label htmlFor="debtor_address_line1">Address Line 1</Label>
                <Input
                  id="debtor_address_line1"
                  value={formData.debtor_address_line1}
                  onChange={(e) => setFormData({ ...formData, debtor_address_line1: e.target.value })}
                />
              </div>
              <div className="col-span-2">
                <Label htmlFor="debtor_address_line2">Address Line 2</Label>
                <Input
                  id="debtor_address_line2"
                  value={formData.debtor_address_line2}
                  onChange={(e) => setFormData({ ...formData, debtor_address_line2: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="debtor_city">City</Label>
                <Input
                  id="debtor_city"
                  value={formData.debtor_city}
                  onChange={(e) => setFormData({ ...formData, debtor_city: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="debtor_state">State</Label>
                <Select
                  value={formData.debtor_state}
                  onValueChange={(value) => setFormData({ ...formData, debtor_state: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select state" />
                  </SelectTrigger>
                  <SelectContent>
                    {US_STATES.map((state) => (
                      <SelectItem key={state} value={state}>{state}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="debtor_zip_code">ZIP Code</Label>
                <Input
                  id="debtor_zip_code"
                  value={formData.debtor_zip_code}
                  onChange={(e) => setFormData({ ...formData, debtor_zip_code: e.target.value })}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="judgment" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="original_judgment_amount">Judgment Amount *</Label>
                <Input
                  id="original_judgment_amount"
                  type="number"
                  step="0.01"
                  value={formData.original_judgment_amount}
                  onChange={(e) => setFormData({ ...formData, original_judgment_amount: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div>
                <Label htmlFor="judgment_date">Judgment Date</Label>
                <Input
                  id="judgment_date"
                  type="date"
                  value={formData.judgment_date}
                  disabled
                  className="bg-muted"
                />
                <p className="text-xs text-muted-foreground mt-1">Contact support to change judgment date</p>
              </div>
              <div>
                <Label htmlFor="court_name">Court Name</Label>
                <Input
                  id="court_name"
                  value={formData.court_name}
                  onChange={(e) => setFormData({ ...formData, court_name: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="court_case_number">Court Case Number</Label>
                <Input
                  id="court_case_number"
                  value={formData.court_case_number}
                  onChange={(e) => setFormData({ ...formData, court_case_number: e.target.value })}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="screening" className="space-y-4 mt-4">
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="has_original_judgment_copy"
                  checked={formData.has_original_judgment_copy}
                  onCheckedChange={(checked) => setFormData({ ...formData, has_original_judgment_copy: checked as boolean })}
                />
                <Label htmlFor="has_original_judgment_copy">I have the original judgment copy</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="previously_assigned"
                  checked={formData.previously_assigned}
                  onCheckedChange={(checked) => setFormData({ ...formData, previously_assigned: checked as boolean })}
                />
                <Label htmlFor="previously_assigned">This judgment was previously assigned to another company</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="is_default_judgment"
                  checked={formData.is_default_judgment}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_default_judgment: checked as boolean })}
                />
                <Label htmlFor="is_default_judgment">This is a default judgment</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="has_bankruptcy_filing"
                  checked={formData.has_bankruptcy_filing}
                  onCheckedChange={(checked) => setFormData({ ...formData, has_bankruptcy_filing: checked as boolean })}
                />
                <Label htmlFor="has_bankruptcy_filing">Debtor has filed for bankruptcy</Label>
              </div>
              <div>
                <Label htmlFor="screening_notes">Additional Notes</Label>
                <Textarea
                  id="screening_notes"
                  value={formData.screening_notes}
                  onChange={(e) => setFormData({ ...formData, screening_notes: e.target.value })}
                  placeholder="Any additional information about this case..."
                  rows={3}
                />
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
