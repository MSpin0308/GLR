import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";

interface Organization {
  id: string;
  name: string;
  contract_type?: string;
  commission_override?: number;
  commission_notes?: string;
}

interface CommissionOverrideDialogProps {
  organization: Organization | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CommissionOverrideDialog({
  organization,
  isOpen,
  onClose,
  onSuccess,
}: CommissionOverrideDialogProps) {
  const [saving, setSaving] = useState(false);
  const [commissionRate, setCommissionRate] = useState(organization?.commission_override?.toString() || "");
  const [notes, setNotes] = useState(organization?.commission_notes || "");

  const handleSave = async () => {
    if (!organization) return;

    const rateNum = parseFloat(commissionRate);
    if (isNaN(rateNum) || rateNum < 0 || rateNum > 100) {
      toast.error("Commission rate must be between 0 and 100");
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from("organizations")
        .update({
          commission_override: rateNum,
          commission_notes: notes || null,
        })
        .eq("id", organization.id);

      if (error) throw error;

      toast.success("Commission override saved successfully");
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error("Error saving commission override:", error);
      toast.error("Failed to save commission override");
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    if (!organization) return;

    if (!confirm("Remove commission override? This organization will revert to standard pricing tiers.")) {
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from("organizations")
        .update({
          commission_override: null,
          commission_notes: null,
        })
        .eq("id", organization.id);

      if (error) throw error;

      toast.success("Commission override removed");
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error("Error removing commission override:", error);
      toast.error("Failed to remove commission override");
    } finally {
      setSaving(false);
    }
  };

  if (!organization) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Set Commission Override</DialogTitle>
          <DialogDescription>
            Organization: {organization.name}
            {organization.contract_type === 'master_agreement' && (
              <Badge variant="outline" className="ml-2">Master Agreement</Badge>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <Label htmlFor="commission">Commission Rate (%)</Label>
            <Input
              id="commission"
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={commissionRate}
              onChange={(e) => setCommissionRate(e.target.value)}
              placeholder="Enter commission rate (e.g., 35)"
            />
            <p className="text-xs text-muted-foreground mt-1">
              {organization.contract_type === 'master_agreement' 
                ? "This rate will apply to ALL cases under the master agreement"
                : "This override will apply to all future cases from this organization"}
            </p>
          </div>

          <div>
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Enter notes about this commission override..."
              rows={3}
            />
          </div>
        </div>

        <DialogFooter className="flex justify-between">
          {organization.commission_override && (
            <Button
              variant="destructive"
              onClick={handleRemove}
              disabled={saving}
            >
              Remove Override
            </Button>
          )}
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save Override
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
