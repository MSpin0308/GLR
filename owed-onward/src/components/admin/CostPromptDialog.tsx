import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { DollarSign, Loader2 } from "lucide-react";

interface CostPromptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseId: string;
  documentType?: string;
  suggestedAmount?: number;
  onCostRecorded?: () => void;
}

interface CostCatalogItem {
  id: string;
  name: string;
  category: string;
  cost_type: string;
  our_cost_cents: number;
  bill_to_debtor_cents: number;
  bill_to_client_cents: number;
  markup_type: string;
  markup_value: number;
  default_amount_cents: number;
}

const COST_TYPE_LABELS = {
  internal_only: { label: 'Internal', color: 'bg-muted text-muted-foreground' },
  debtor_recoverable: { label: 'Recoverable', color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' },
  client_billable: { label: 'Client Billable', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' },
};

export function CostPromptDialog({ 
  open, 
  onOpenChange, 
  caseId, 
  documentType,
  suggestedAmount,
  onCostRecorded 
}: CostPromptDialogProps) {
  const [loading, setLoading] = useState(false);
  const [catalogItems, setCatalogItems] = useState<CostCatalogItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [selectedCatalogId, setSelectedCatalogId] = useState<string>("");
  const [formData, setFormData] = useState({
    vendor: "",
    cost_type: "",
    cost_recovery_type: "debtor_recoverable",
    amount: suggestedAmount || 0,
    description: "",
    billable_to_debtor: true,
    reimbursable_from_collection: true
  });

  // Fetch cost catalog items
  useEffect(() => {
    const fetchCatalog = async () => {
      setLoadingCatalog(true);
      const { data, error } = await supabase
        .from('cost_catalog')
        .select('*')
        .order('category', { ascending: true })
        .order('name', { ascending: true });

      if (error) {
        console.error('Error fetching cost catalog:', error);
      } else {
        setCatalogItems(data || []);
      }
      setLoadingCatalog(false);
    };

    if (open) {
      fetchCatalog();
    }
  }, [open]);

  // When a catalog item is selected, auto-populate form
  const handleCatalogSelect = (catalogId: string) => {
    setSelectedCatalogId(catalogId);
    const item = catalogItems.find(c => c.id === catalogId);
    if (item) {
      let amount = item.our_cost_cents / 100;
      if (item.cost_type === 'debtor_recoverable') {
        amount = item.bill_to_debtor_cents / 100;
      } else if (item.cost_type === 'client_billable') {
        amount = item.bill_to_client_cents / 100;
      } else if (item.markup_type === 'fixed') {
        amount = item.markup_value;
      } else if (item.markup_type === 'multiplier') {
        amount = (item.our_cost_cents / 100) * item.markup_value;
      }

      setFormData({
        ...formData,
        vendor: item.name,
        cost_type: item.name,
        cost_recovery_type: item.cost_type,
        amount: amount,
        billable_to_debtor: item.cost_type === 'debtor_recoverable',
        reimbursable_from_collection: item.cost_type === 'debtor_recoverable',
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.vendor || formData.amount <= 0) {
      toast.error("Please fill in all required fields");
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      // Insert cost record with catalog reference
      const { error: costError } = await supabase
        .from('case_costs')
        .insert({
          case_id: caseId,
          vendor: formData.vendor,
          cost_type: formData.cost_type || formData.vendor,
          cost_recovery_type: formData.cost_recovery_type,
          amount: formData.amount,
          description: formData.description || `${formData.cost_type || formData.vendor}`,
          billable_to_debtor: formData.billable_to_debtor,
          reimbursable_from_collection: formData.reimbursable_from_collection,
          created_by: user?.id,
          cost_catalog_id: selectedCatalogId || null,
        });

      if (costError) throw costError;

      // Log activity
      await supabase.from('case_activities').insert({
        case_id: caseId,
        activity_type: 'cost_recorded',
        description: `Recorded ${formData.vendor} cost: $${formData.amount.toFixed(2)} (${formData.cost_recovery_type})`,
        performed_by: user?.id
      });

      toast.success("Cost recorded successfully");
      onCostRecorded?.();
      onOpenChange(false);
      
      // Reset form
      setSelectedCatalogId("");
      setFormData({
        vendor: "",
        cost_type: "",
        cost_recovery_type: "debtor_recoverable",
        amount: 0,
        description: "",
        billable_to_debtor: true,
        reimbursable_from_collection: true
      });
    } catch (error: any) {
      console.error('Error recording cost:', error);
      toast.error(error.message || "Failed to record cost");
    } finally {
      setLoading(false);
    }
  };

  // Group catalog items by category
  const groupedItems = catalogItems.reduce((acc, item) => {
    const category = item.category || 'other';
    if (!acc[category]) acc[category] = [];
    acc[category].push(item);
    return acc;
  }, {} as Record<string, CostCatalogItem[]>);

  const categoryLabels: Record<string, string> = {
    api_services: 'API & Search Services',
    skip_trace: 'Skip Trace Services',
    filing_fees: 'Court/Filing Fees',
    enforcement: 'Enforcement Actions',
    other: 'Other',
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Record Cost
          </DialogTitle>
          <DialogDescription>
            Select a cost from the catalog or enter custom details
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Cost Catalog Selection */}
          <div>
            <Label>Select from Cost Catalog</Label>
            {loadingCatalog ? (
              <div className="flex items-center gap-2 text-muted-foreground py-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading catalog...
              </div>
            ) : (
              <Select value={selectedCatalogId} onValueChange={handleCatalogSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a cost item..." />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {Object.entries(groupedItems).map(([category, items]) => (
                    <div key={category}>
                      <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground bg-muted/50">
                        {categoryLabels[category] || category}
                      </div>
                      {items.map(item => {
                        const typeConfig = COST_TYPE_LABELS[item.cost_type];
                        let displayAmount = item.default_amount_cents / 100;
                        
                        return (
                          <SelectItem key={item.id} value={item.id}>
                            <div className="flex items-center justify-between w-full gap-4">
                              <span>{item.name}</span>
                              <div className="flex items-center gap-2">
                                <Badge className={typeConfig?.color || ''} variant="outline">
                                  {typeConfig?.label}
                                </Badge>
                                <span className="text-muted-foreground font-mono">
                                  ${displayAmount.toFixed(2)}
                                </span>
                              </div>
                            </div>
                          </SelectItem>
                        );
                      })}
                    </div>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Selected item info */}
          {selectedCatalogId && (
            <div className="p-3 bg-muted/50 rounded-lg space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-medium">{formData.vendor}</span>
                <Badge className={COST_TYPE_LABELS[formData.cost_recovery_type as keyof typeof COST_TYPE_LABELS]?.color || ''}>
                  {COST_TYPE_LABELS[formData.cost_recovery_type as keyof typeof COST_TYPE_LABELS]?.label || formData.cost_recovery_type}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {formData.cost_recovery_type === 'debtor_recoverable' 
                  ? 'This cost will be added to the judgment balance'
                  : formData.cost_recovery_type === 'client_billable'
                  ? 'This cost will be billed to the client'
                  : 'This cost will be deducted from JRS share'}
              </p>
            </div>
          )}

          {/* Manual entry fields */}
          <div>
            <Label htmlFor="vendor">Vendor/Service Name *</Label>
            <Input
              id="vendor"
              value={formData.vendor}
              onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
              placeholder="Enter vendor name..."
              required
            />
          </div>

          <div>
            <Label htmlFor="amount">Amount ($) *</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
              placeholder="0.00"
            />
            {suggestedAmount && suggestedAmount > 0 && !selectedCatalogId && (
              <p className="text-xs text-muted-foreground mt-1">
                Suggested: ${suggestedAmount.toFixed(2)} (state filing fee)
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="cost_recovery_type">Cost Type *</Label>
            <Select 
              value={formData.cost_recovery_type} 
              onValueChange={(value) => setFormData({ 
                ...formData, 
                cost_recovery_type: value,
                billable_to_debtor: value === 'debtor_recoverable',
                reimbursable_from_collection: value === 'debtor_recoverable',
              })}
            >
              <SelectTrigger id="cost_recovery_type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="internal_only">
                  <div className="flex items-center gap-2">
                    <Badge className={COST_TYPE_LABELS.internal_only.color}>Internal</Badge>
                    <span>Deducted from JRS share</span>
                  </div>
                </SelectItem>
                <SelectItem value="debtor_recoverable">
                  <div className="flex items-center gap-2">
                    <Badge className={COST_TYPE_LABELS.debtor_recoverable.color}>Recoverable</Badge>
                    <span>Added to judgment</span>
                  </div>
                </SelectItem>
                <SelectItem value="client_billable">
                  <div className="flex items-center gap-2">
                    <Badge className={COST_TYPE_LABELS.client_billable.color}>Client Billable</Badge>
                    <span>Charged to client</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="description">Description (Optional)</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Additional notes..."
              rows={2}
            />
          </div>

          <div className="flex gap-4 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
            >
              Skip for Now
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="flex-1"
            >
              {loading ? "Recording..." : "Record Cost"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}