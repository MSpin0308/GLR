import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { CheckCircle2, Loader2, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface VerifyLeadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lead: {
    id: string;
    lead_type: string;
    data: any;
    case_id?: string;
  } | null;
  onSuccess: () => void;
}

const VERIFICATION_METHODS = [
  { value: "phone_call", label: "Phone Call Confirmation" },
  { value: "document", label: "Document Review" },
  { value: "skip_trace", label: "Skip Trace Cross-Reference" },
  { value: "cross_reference", label: "Multiple Source Cross-Reference" },
  { value: "site_visit", label: "Site Visit / Physical Verification" },
  { value: "client_confirmation", label: "Client Confirmation" },
  { value: "public_records", label: "Public Records Match" },
  { value: "other", label: "Other" },
];

export function VerifyLeadDialog({ open, onOpenChange, lead, onSuccess }: VerifyLeadDialogProps) {
  const [verificationMethod, setVerificationMethod] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [applyToCase, setApplyToCase] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleVerify = async () => {
    if (!lead) return;
    
    if (!verificationMethod) {
      toast.error("Please select a verification method");
      return;
    }

    setIsSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      // Update lead status
      const { error } = await supabase
        .from("debtor_intelligence_leads")
        .update({
          status: "verified",
          reviewed_by: user?.id || null,
          reviewed_at: new Date().toISOString(),
          verification_method: verificationMethod,
          review_notes: notes || null,
        })
        .eq("id", lead.id);

      if (error) throw error;

      // If applyToCase is checked, update the case's current intel
      if (applyToCase && lead.case_id) {
        const updatePayload: Record<string, any> = {};
        const data = lead.data || {};
        
        switch (lead.lead_type) {
          case "employment":
            if (data.employer_name) updatePayload.employer_name = data.employer_name;
            if (data.address) updatePayload.employer_address = data.address;
            if (data.phone) updatePayload.employer_phone = data.phone;
            updatePayload.employment_last_verified_date = new Date().toISOString().split('T')[0];
            break;
          case "address":
            if (data.full_address || data.address || data.street) {
              updatePayload.debtor_address_line1 = data.full_address || data.address || data.street;
            }
            if (data.city) updatePayload.debtor_city = data.city;
            if (data.state) updatePayload.debtor_state = data.state;
            if (data.zip_code || data.zip) updatePayload.debtor_zip_code = data.zip_code || data.zip;
            if (data.county) updatePayload.debtor_county = data.county;
            updatePayload.address_last_verified_date = new Date().toISOString().split('T')[0];
            break;
          case "phone":
            if (data.phone_number) updatePayload.debtor_phone = data.phone_number;
            break;
          case "email":
            if (data.email) updatePayload.debtor_email = data.email;
            break;
          case "bank":
          case "banking":
            if (data.bank_name) updatePayload.known_bank_name = data.bank_name;
            if (data.bank_name) updatePayload.direct_deposit_bank = data.bank_name;
            break;
          case "vehicle":
            if (data.make) updatePayload.vehicle_make = data.make;
            if (data.model) updatePayload.vehicle_model = data.model;
            if (data.year) updatePayload.vehicle_year = data.year;
            if (data.color) updatePayload.vehicle_color = data.color;
            if (data.vin) updatePayload.vehicle_vin = data.vin;
            if (data.plate || data.license_plate) updatePayload.vehicle_license_plate = data.plate || data.license_plate;
            break;
        }
        
        if (Object.keys(updatePayload).length > 0) {
          await supabase.from("cases").update(updatePayload).eq("id", lead.case_id);
        }
      }

      // Trigger score recalculation
      if (lead.case_id) {
        try {
          const { data: scoreData } = await supabase.functions.invoke('calculate-verification-score', {
            body: { case_id: lead.case_id }
          });
          
          if (scoreData?.new_score !== undefined && scoreData?.old_score !== undefined) {
            toast.success(`Lead verified! Score updated: ${scoreData.old_score}% → ${scoreData.new_score}%`, {
              duration: 5000
            });
          } else {
            toast.success(applyToCase 
              ? "Lead verified & applied to Debtor Current Intel!" 
              : "Lead verified successfully",
              { duration: 4000 }
            );
          }
        } catch (scoreErr) {
          console.error('Score calculation failed:', scoreErr);
          toast.success(applyToCase 
            ? "Lead verified & applied to Debtor Current Intel!" 
            : "Lead verified successfully"
          );
        }
      } else {
        toast.success("Lead verified successfully");
      }

      onSuccess();
      onOpenChange(false);
      
      // Reset form
      setVerificationMethod("");
      setNotes("");
      setApplyToCase(true);
    } catch (error: any) {
      console.error("Verification error:", error);
      toast.error(`Failed to verify lead: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getLeadDisplayName = () => {
    if (!lead) return "";
    const data = lead.data || {};
    switch (lead.lead_type) {
      case "employment":
        return data.employer_name || "Employment Lead";
      case "address":
        return data.address || `${data.city || ''}, ${data.state || ''}`.trim() || "Address Lead";
      case "bank":
        return data.bank_name || "Bank Lead";
      case "vehicle":
        return `${data.year || ''} ${data.make || ''} ${data.model || ''}`.trim() || "Vehicle Lead";
      default:
        return `${lead.lead_type} Lead`;
    }
  };

  const canApplyToCase = lead?.lead_type && ['employment', 'address', 'bank', 'banking', 'phone', 'email', 'vehicle'].includes(lead.lead_type);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            Verify & Apply Lead
          </DialogTitle>
          <DialogDescription>
            Confirm this lead as accurate for: <strong>{getLeadDisplayName()}</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="method">Verification Method *</Label>
            <Select value={verificationMethod} onValueChange={setVerificationMethod}>
              <SelectTrigger>
                <SelectValue placeholder="How was this verified?" />
              </SelectTrigger>
              <SelectContent>
                {VERIFICATION_METHODS.map((method) => (
                  <SelectItem key={method.value} value={method.value}>
                    {method.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Verification Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="e.g., Confirmed via phone call to HR on 12/4/2024, spoke with Jane Doe"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          {/* Apply to Case Option */}
          {canApplyToCase && (
            <div className="flex items-start gap-3 p-3 bg-primary/5 rounded-lg border border-primary/20">
              <Checkbox
                id="applyToCase"
                checked={applyToCase}
                onCheckedChange={(checked) => setApplyToCase(checked === true)}
                className="mt-0.5"
              />
              <div className="space-y-1">
                <Label htmlFor="applyToCase" className="font-medium cursor-pointer flex items-center gap-1.5">
                  <ArrowRight className="h-3.5 w-3.5 text-primary" />
                  Apply to Debtor Current Intel
                </Label>
                <p className="text-xs text-muted-foreground">
                  Update the Overview tab's "Debtor Current Intel" card with this verified information
                </p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button onClick={handleVerify} disabled={isSubmitting} className="bg-green-600 hover:bg-green-700">
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Verifying...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 mr-2" />
                {applyToCase && canApplyToCase ? 'Verify & Apply' : 'Verify Lead'}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}