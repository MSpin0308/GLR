import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { RolodexAutocomplete } from "@/components/rolodex/RolodexAutocomplete";
import type { RolodexOrganization } from "@/types/rolodex_types_uuid";

interface EnforcementDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseId: string;
  enforcementId?: string;
  actionType?: string;
  onSaved?: () => void;
  defaultState?: string;
}

interface Asset {
  id: string;
  asset_type: string;
  description: string;
  employer_name?: string;
  bank_name?: string;
  property_address?: string;
}

export function EnforcementDetailDialog({
  open,
  onOpenChange,
  caseId,
  enforcementId,
  actionType: initialActionType,
  onSaved,
  defaultState,
}: EnforcementDetailDialogProps) {
  const [loading, setLoading] = useState(false);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [actionType, setActionType] = useState(initialActionType || "");
  const [selectedSheriff, setSelectedSheriff] = useState<RolodexOrganization | null>(null);
  const [formData, setFormData] = useState({
    asset_id: "",
    notes: "",
    filing_reference: "",
    court_filing_date: "",
    court_filing_number: "",
    next_action_date: "",
    // Wage Garnishment specific
    garnishment_percent: "25",
    // Bank Levy specific
    levy_amount: "",
    // Property Lien specific
    lien_amount: "",
    renewal_due_date: "",
  });

  useEffect(() => {
    if (open && caseId) {
      fetchAssets();
      if (enforcementId) {
        fetchEnforcementDetails();
      }
    }
  }, [open, caseId, enforcementId]);

  const fetchAssets = async () => {
    try {
      const { data, error } = await supabase
        .from("debtor_assets")
        .select("*")
        .eq("case_id", caseId)
        .eq("exempt", false)
        .order("priority_score", { ascending: false });

      if (error) throw error;
      setAssets(data || []);
    } catch (error: any) {
      console.error("Error fetching assets:", error);
      toast.error("Failed to load assets");
    }
  };

  const fetchEnforcementDetails = async () => {
    try {
      const { data, error } = await supabase
        .from("enforcement_actions")
        .select("*")
        .eq("id", enforcementId)
        .single();

      if (error) throw error;

      setActionType(data.action_type);
      setFormData({
        asset_id: data.asset_id || "",
        notes: data.notes || "",
        filing_reference: data.filing_reference || "",
        court_filing_date: data.court_filing_date || "",
        court_filing_number: data.court_filing_number || "",
        next_action_date: data.next_action_date || "",
        garnishment_percent: data.garnishment_percent?.toString() || "25",
        levy_amount: data.levy_amount?.toString() || "",
        lien_amount: (data.metadata && typeof data.metadata === 'object' && 'lien_amount' in data.metadata 
          ? (data.metadata as any).lien_amount?.toString() 
          : "") || "",
        renewal_due_date: data.renewal_due_date || "",
      });
    } catch (error: any) {
      console.error("Error fetching enforcement details:", error);
      toast.error("Failed to load enforcement details");
    }
  };

  async function linkSheriffToEnforcement(enforcementId: string, orgId: string) {
    const { error } = await supabase.from("rolodex_org_roles").insert({
      organization_id: orgId,
      related_type: "enforcement_action",
      related_id: enforcementId,
      role: "sheriff_for",
      valid_from: new Date().toISOString().slice(0, 10),
    });
    if (error) throw error;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const enforcementData: any = {
        case_id: caseId,
        action_type: actionType,
        asset_id: formData.asset_id || null,
        notes: formData.notes,
        filing_reference: formData.filing_reference || null,
        court_filing_date: formData.court_filing_date || null,
        court_filing_number: formData.court_filing_number || null,
        next_action_date: formData.next_action_date || null,
        renewal_due_date: formData.renewal_due_date || null,
        created_by: user.id,
      };

      // Add type-specific fields
      if (actionType === "wage_garnishment") {
        enforcementData.garnishment_percent = parseFloat(formData.garnishment_percent);
        
        // Create/update garnishments table entry
        const garnishmentData = {
          case_id: caseId,
          employer_name: assets.find(a => a.id === formData.asset_id)?.employer_name,
          cap_percent: parseFloat(formData.garnishment_percent),
          status: "pending",
        };

        if (enforcementId) {
          await supabase.from("garnishments").update(garnishmentData).eq("case_id", caseId);
        } else {
          await supabase.from("garnishments").insert(garnishmentData);
        }
      }

      if (actionType === "bank_levy") {
        enforcementData.levy_amount = parseFloat(formData.levy_amount);
        
        // Create/update bank_levies table entry
        const selectedAsset = assets.find(a => a.id === formData.asset_id);
        if (selectedAsset && !enforcementId) {
          // Will be created after enforcement action is inserted
        }
      }

      if (actionType === "property_lien") {
        enforcementData.metadata = {
          lien_amount: parseFloat(formData.lien_amount),
        };
      }

      // Insert or update enforcement action
      let enforcementResult;
      if (enforcementId) {
        const { data, error } = await supabase
          .from("enforcement_actions")
          .update(enforcementData)
          .eq("id", enforcementId)
          .select()
          .single();

        if (error) throw error;
        enforcementResult = data;
        toast.success("Enforcement action updated");
      } else {
        const { data, error } = await supabase
          .from("enforcement_actions")
          .insert(enforcementData)
          .select()
          .single();

        if (error) throw error;
        enforcementResult = data;

        // Create bank levy or property lien record if needed
        if (actionType === "bank_levy") {
          const selectedAsset = assets.find(a => a.id === formData.asset_id);
          if (selectedAsset) {
            await supabase.from("bank_levies").insert({
              enforcement_action_id: data.id,
              bank_name: selectedAsset.bank_name || "Unknown",
              bank_address: selectedAsset.description || "",
              account_number_last4: selectedAsset.description?.slice(-4) || "",
              levy_amount: parseFloat(formData.levy_amount),
            });
          }
        }

        if (actionType === "property_lien") {
          const selectedAsset = assets.find(a => a.id === formData.asset_id);
          if (selectedAsset) {
            await supabase.from("property_liens").insert({
              enforcement_action_id: data.id,
              property_address: selectedAsset.property_address || "",
              property_type: "Unknown",
              county: "Unknown",
              lien_amount: parseFloat(formData.lien_amount),
            });
          }
        }

        toast.success("Enforcement action created");
      }

      // Link sheriff if selected
      if (selectedSheriff && enforcementResult?.id) {
        await linkSheriffToEnforcement(enforcementResult.id, selectedSheriff.id);
      }

      // Create activity log
      await supabase.from("case_activities").insert({
        case_id: caseId,
        activity_type: enforcementId ? "EnforcementUpdated" : "EnforcementCreated",
        description: `${actionType} ${enforcementId ? "updated" : "initiated"}`,
        outcome: formData.notes || null,
        related_enforcement_id: enforcementResult.id,
        performed_by: user.id,
      });

      onSaved?.();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error saving enforcement:", error);
      toast.error(error.message || "Failed to save enforcement action");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {enforcementId ? "Edit" : "Create"} Enforcement Action
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Action Type */}
          {!enforcementId && (
            <div className="space-y-2">
              <Label htmlFor="action_type">Action Type *</Label>
              <Select value={actionType} onValueChange={setActionType} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select enforcement type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="wage_garnishment">Wage Garnishment</SelectItem>
                  <SelectItem value="bank_levy">Bank Levy</SelectItem>
                  <SelectItem value="property_lien">Property Lien</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Asset Selection */}
          <div className="space-y-2">
            <Label htmlFor="asset_id">Related Asset</Label>
            <Select
              value={formData.asset_id}
              onValueChange={(value) => setFormData({ ...formData, asset_id: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select asset (optional)" />
              </SelectTrigger>
              <SelectContent>
                {assets.map((asset) => (
                  <SelectItem key={asset.id} value={asset.id}>
                    {asset.asset_type}: {asset.employer_name || asset.bank_name || asset.property_address || asset.description}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Type-specific fields */}
          {actionType === "wage_garnishment" && (
            <div className="space-y-2">
              <Label htmlFor="garnishment_percent">Garnishment Percentage</Label>
              <Input
                id="garnishment_percent"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={formData.garnishment_percent}
                onChange={(e) => setFormData({ ...formData, garnishment_percent: e.target.value })}
                placeholder="25"
              />
              <p className="text-sm text-muted-foreground">Michigan law: 25% of disposable income</p>
            </div>
          )}

          {actionType === "bank_levy" && (
            <div className="space-y-2">
              <Label htmlFor="levy_amount">Levy Amount *</Label>
              <Input
                id="levy_amount"
                type="number"
                step="0.01"
                min="0"
                value={formData.levy_amount}
                onChange={(e) => setFormData({ ...formData, levy_amount: e.target.value })}
                placeholder="1000.00"
                required
              />
            </div>
          )}

          {actionType === "property_lien" && (
            <div className="space-y-2">
              <Label htmlFor="lien_amount">Lien Amount *</Label>
              <Input
                id="lien_amount"
                type="number"
                step="0.01"
                min="0"
                value={formData.lien_amount}
                onChange={(e) => setFormData({ ...formData, lien_amount: e.target.value })}
                placeholder="5000.00"
                required
              />
            </div>
          )}

          {/* Sheriff Selection - for property execution, vehicle seizure, wage garnishment, bank levy */}
          {(actionType === "wage_garnishment" || actionType === "bank_levy" || actionType === "property_lien") && (
            <div className="space-y-2">
              <Label>Sheriff (Civil Division)</Label>
              <RolodexAutocomplete
                type="sheriff"
                state={defaultState}
                placeholder="Type sheriff office…"
                onSelect={(org) => {
                  setSelectedSheriff(org);
                  toast.success(`Sheriff selected: ${org.display_name || org.legal_name}`);
                }}
                onCreateNew={(name) => {
                  toast.message(`Use Rolodex Quick Add to create "${name}" if needed.`);
                }}
                showTags
              />
            </div>
          )}

          {/* Court Filing Information */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="court_filing_date">Court Filing Date</Label>
              <Input
                id="court_filing_date"
                type="date"
                value={formData.court_filing_date}
                onChange={(e) => setFormData({ ...formData, court_filing_date: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="court_filing_number">Court Filing Number</Label>
              <Input
                id="court_filing_number"
                type="text"
                value={formData.court_filing_number}
                onChange={(e) => setFormData({ ...formData, court_filing_number: e.target.value })}
                placeholder="2024-CV-12345"
              />
            </div>
          </div>

          {/* Action Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="next_action_date">Next Action Date</Label>
              <Input
                id="next_action_date"
                type="date"
                value={formData.next_action_date}
                onChange={(e) => setFormData({ ...formData, next_action_date: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="renewal_due_date">Renewal Due Date</Label>
              <Input
                id="renewal_due_date"
                type="date"
                value={formData.renewal_due_date}
                onChange={(e) => setFormData({ ...formData, renewal_due_date: e.target.value })}
              />
            </div>
          </div>

          {/* Filing Reference */}
          <div className="space-y-2">
            <Label htmlFor="filing_reference">Filing Reference</Label>
            <Input
              id="filing_reference"
              type="text"
              value={formData.filing_reference}
              onChange={(e) => setFormData({ ...formData, filing_reference: e.target.value })}
              placeholder="Internal reference or tracking number"
            />
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Additional notes about this enforcement action"
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {enforcementId ? "Update" : "Create"} Enforcement
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
