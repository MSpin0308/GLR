import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface EditAssetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asset: any;
  onSuccess?: () => void;
}

export function EditAssetDialog({ open, onOpenChange, asset, onSuccess }: EditAssetDialogProps) {
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    description: "",
    asset_type: "",
    estimated_value: "",
    // Bank fields
    bank_name: "",
    account_type: "",
    account_number_last4: "",
    // Employment fields
    employer_name: "",
    employer_address: "",
    estimated_income: "",
    income_frequency: "",
    // Property fields
    property_address: "",
    is_dwelling: false,
    is_business_property: false,
    // General
    notes: "",
    exemption_reason: "",
  });

  useEffect(() => {
    if (asset) {
      setFormData({
        description: asset.description || "",
        asset_type: asset.asset_type || "",
        estimated_value: asset.estimated_value?.toString() || "",
        bank_name: asset.bank_name || "",
        account_type: asset.account_type || "",
        account_number_last4: asset.account_number_last4 || "",
        employer_name: asset.employer_name || "",
        employer_address: asset.employer_address || "",
        estimated_income: asset.estimated_income?.toString() || "",
        income_frequency: asset.income_frequency || "",
        property_address: asset.property_address || "",
        is_dwelling: asset.is_dwelling || false,
        is_business_property: asset.is_business_property || false,
        notes: asset.notes || "",
        exemption_reason: asset.exemption_reason || "",
      });
    }
  }, [asset]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!asset?.id) return;

    setSaving(true);
    try {
      const updateData: any = {
        description: formData.description,
        asset_type: formData.asset_type,
        estimated_value: formData.estimated_value ? parseFloat(formData.estimated_value) : null,
        notes: formData.notes || null,
        exemption_reason: formData.exemption_reason || null,
        updated_at: new Date().toISOString(),
      };

      // Add type-specific fields
      if (formData.asset_type === "bank_account") {
        updateData.bank_name = formData.bank_name || null;
        updateData.account_type = formData.account_type || null;
        updateData.account_number_last4 = formData.account_number_last4 || null;
      } else if (formData.asset_type === "employment") {
        updateData.employer_name = formData.employer_name || null;
        updateData.employer_address = formData.employer_address || null;
        updateData.estimated_income = formData.estimated_income ? parseFloat(formData.estimated_income) : null;
        updateData.income_frequency = formData.income_frequency || null;
      } else if (formData.asset_type === "real_property" || formData.asset_type === "real_estate") {
        updateData.property_address = formData.property_address || null;
        updateData.is_dwelling = formData.is_dwelling;
        updateData.is_business_property = formData.is_business_property;
      }

      const { error } = await supabase
        .from("debtor_assets")
        .update(updateData)
        .eq("id", asset.id);

      if (error) throw error;

      toast.success("Asset updated successfully");
      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      toast.error(`Failed to update asset: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const assetType = formData.asset_type;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Asset</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Common Fields */}
          <div className="space-y-2">
            <Label>Asset Type</Label>
            <Select 
              value={formData.asset_type} 
              onValueChange={(v) => setFormData(prev => ({ ...prev, asset_type: v }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bank_account">Bank Account</SelectItem>
                <SelectItem value="employment">Employment</SelectItem>
                <SelectItem value="real_property">Real Property</SelectItem>
                <SelectItem value="vehicle">Vehicle</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Input
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Asset description"
              required
            />
          </div>

          <div className="space-y-2">
            <Label>Estimated Value ($)</Label>
            <Input
              type="number"
              step="0.01"
              value={formData.estimated_value}
              onChange={(e) => setFormData(prev => ({ ...prev, estimated_value: e.target.value }))}
              placeholder="0.00"
            />
          </div>

          {/* Bank Account Fields */}
          {assetType === "bank_account" && (
            <>
              <div className="space-y-2">
                <Label>Bank Name</Label>
                <Input
                  value={formData.bank_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, bank_name: e.target.value }))}
                  placeholder="Chase, Wells Fargo, etc."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Account Type</Label>
                  <Select 
                    value={formData.account_type} 
                    onValueChange={(v) => setFormData(prev => ({ ...prev, account_type: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="checking">Checking</SelectItem>
                      <SelectItem value="savings">Savings</SelectItem>
                      <SelectItem value="money_market">Money Market</SelectItem>
                      <SelectItem value="cd">CD</SelectItem>
                      <SelectItem value="unknown">Unknown</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Last 4 Digits</Label>
                  <Input
                    value={formData.account_number_last4}
                    onChange={(e) => setFormData(prev => ({ ...prev, account_number_last4: e.target.value }))}
                    placeholder="1234"
                    maxLength={4}
                  />
                </div>
              </div>
            </>
          )}

          {/* Employment Fields */}
          {assetType === "employment" && (
            <>
              <div className="space-y-2">
                <Label>Employer Name</Label>
                <Input
                  value={formData.employer_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, employer_name: e.target.value }))}
                  placeholder="Company name"
                />
              </div>
              <div className="space-y-2">
                <Label>Employer Address</Label>
                <Input
                  value={formData.employer_address}
                  onChange={(e) => setFormData(prev => ({ ...prev, employer_address: e.target.value }))}
                  placeholder="Full address"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Estimated Income ($)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.estimated_income}
                    onChange={(e) => setFormData(prev => ({ ...prev, estimated_income: e.target.value }))}
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Frequency</Label>
                  <Select 
                    value={formData.income_frequency} 
                    onValueChange={(v) => setFormData(prev => ({ ...prev, income_frequency: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="biweekly">Bi-weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="annual">Annual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </>
          )}

          {/* Real Property Fields */}
          {(assetType === "real_property" || assetType === "real_estate") && (
            <>
              <div className="space-y-2">
                <Label>Property Address</Label>
                <Input
                  value={formData.property_address}
                  onChange={(e) => setFormData(prev => ({ ...prev, property_address: e.target.value }))}
                  placeholder="Full property address"
                />
              </div>
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="is_dwelling"
                    checked={formData.is_dwelling}
                    onCheckedChange={(c) => setFormData(prev => ({ ...prev, is_dwelling: !!c }))}
                  />
                  <Label htmlFor="is_dwelling" className="text-sm font-normal">Primary Dwelling</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="is_business"
                    checked={formData.is_business_property}
                    onCheckedChange={(c) => setFormData(prev => ({ ...prev, is_business_property: !!c }))}
                  />
                  <Label htmlFor="is_business" className="text-sm font-normal">Business Property</Label>
                </div>
              </div>
            </>
          )}

          {/* Exemption Reason */}
          <div className="space-y-2">
            <Label>Exemption Reason (if applicable)</Label>
            <Input
              value={formData.exemption_reason}
              onChange={(e) => setFormData(prev => ({ ...prev, exemption_reason: e.target.value }))}
              placeholder="Reason for exemption"
            />
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label>Notes</Label>
            <Textarea
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Additional notes about this asset"
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
