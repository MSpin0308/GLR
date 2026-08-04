import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DollarSign, Search, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

interface RecordCostDialogProps {
  caseId: string;
  onCostRecorded?: () => void;
  triggerButton?: React.ReactNode;
}

interface CostCatalogItem {
  id: string;
  name: string;
  category: string;
  cost_type: string;
  our_cost_cents: number | null;
  bill_to_debtor_cents: number | null;
  bill_to_client_cents: number | null;
  default_amount_cents: number | null;
}

const CATEGORY_LABELS: Record<string, string> = {
  api_services: "API Services",
  skip_trace: "Skip Trace",
  enforcement: "Enforcement",
  filing_fees: "Filing Fees",
  mail_postage: "Mail & Postage",
  other: "Other",
};

const COST_TYPE_BADGES: Record<string, { label: string; variant: "default" | "secondary" | "outline" }> = {
  internal_only: { label: "Internal", variant: "secondary" },
  debtor_recoverable: { label: "Recoverable", variant: "default" },
  client_billable: { label: "Client Billable", variant: "outline" },
};

export function RecordCostDialog({ caseId, onCostRecorded, triggerButton }: RecordCostDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [catalogItems, setCatalogItems] = useState<CostCatalogItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCatalogId, setSelectedCatalogId] = useState<string>("");
  
  const [formData, setFormData] = useState({
    vendor: "",
    cost_type: "",
    description: "",
    amount: "",
    billable_to_client: false,
    reimbursable_from_collection: true,
    county: "",
    cost_recovery_type: "recoverable" as string,
  });

  // Fetch cost catalog when dialog opens
  useEffect(() => {
    if (open) {
      fetchCatalog();
    }
  }, [open]);

  const fetchCatalog = async () => {
    setLoadingCatalog(true);
    try {
      const { data, error } = await supabase
        .from("cost_catalog")
        .select("id, name, category, cost_type, our_cost_cents, bill_to_debtor_cents, bill_to_client_cents, default_amount_cents")
        .order("category")
        .order("name");

      if (error) throw error;
      setCatalogItems(data || []);
    } catch (error: any) {
      console.error("Error fetching cost catalog:", error);
      toast.error("Failed to load cost catalog");
    } finally {
      setLoadingCatalog(false);
    }
  };

  // Handle catalog item selection
  const handleCatalogSelect = (catalogId: string) => {
    setSelectedCatalogId(catalogId);
    const item = catalogItems.find(c => c.id === catalogId);
    if (item) {
      // Determine cost recovery type and flags from catalog cost_type
      let billableToClient = false;
      let reimbursableFromCollection = false;
      let costRecoveryType = "internal";

      if (item.cost_type === "debtor_recoverable") {
        reimbursableFromCollection = true;
        costRecoveryType = "recoverable";
      } else if (item.cost_type === "client_billable") {
        billableToClient = true;
        costRecoveryType = "client_billable";
      }

      // Determine the amount to use based on cost type
      let amountCents = item.default_amount_cents;
      if (item.cost_type === "debtor_recoverable" && item.bill_to_debtor_cents) {
        amountCents = item.bill_to_debtor_cents;
      } else if (item.cost_type === "client_billable" && item.bill_to_client_cents) {
        amountCents = item.bill_to_client_cents;
      } else if (item.our_cost_cents) {
        amountCents = item.our_cost_cents;
      }

      setFormData({
        ...formData,
        vendor: "",
        cost_type: item.category,
        description: item.name,
        amount: amountCents ? (amountCents / 100).toFixed(2) : "",
        billable_to_client: billableToClient,
        reimbursable_from_collection: reimbursableFromCollection,
        cost_recovery_type: costRecoveryType,
      });
    }
  };

  // Filter catalog items by search term
  const filteredCatalogItems = catalogItems.filter(item =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Group items by category
  const groupedItems = filteredCatalogItems.reduce((acc, item) => {
    const category = item.category || "other";
    if (!acc[category]) acc[category] = [];
    acc[category].push(item);
    return acc;
  }, {} as Record<string, CostCatalogItem[]>);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Insert cost record with cost_catalog_id
      const { data: costData, error: costError } = await supabase
        .from("case_costs")
        .insert({
          case_id: caseId,
          vendor: formData.vendor,
          cost_type: formData.cost_type,
          description: formData.description,
          amount: parseFloat(formData.amount),
          billable_to_client: formData.billable_to_client,
          reimbursable_from_collection: formData.reimbursable_from_collection,
          cost_recovery_type: formData.cost_recovery_type,
          county: formData.county || null,
          cost_catalog_id: selectedCatalogId || null,
          created_by: user.id,
        })
        .select()
        .single();

      if (costError) throw costError;

      // Create activity log entry
      const { error: activityError } = await supabase
        .from("case_activities")
        .insert({
          case_id: caseId,
          activity_type: "CostIncurred",
          description: `${formData.cost_type} cost recorded: ${formData.description}`,
          outcome: `$${formData.amount} from ${formData.vendor}`,
          related_cost_id: costData.id,
          performed_by: user.id,
        });

      if (activityError) throw activityError;

      toast.success(`Cost recorded: $${formData.amount} from ${formData.vendor}`);
      setOpen(false);
      resetForm();
      onCostRecorded?.();
    } catch (error: any) {
      console.error("Error recording cost:", error);
      toast.error(error.message || "Failed to record cost");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      vendor: "",
      cost_type: "",
      description: "",
      amount: "",
      billable_to_client: false,
      reimbursable_from_collection: true,
      county: "",
      cost_recovery_type: "recoverable",
    });
    setSelectedCatalogId("");
    setSearchTerm("");
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      setOpen(isOpen);
      if (!isOpen) resetForm();
    }}>
      <DialogTrigger asChild>
        {triggerButton || (
          <Button variant="outline" size="sm" className="gap-2">
            <DollarSign className="h-4 w-4" />
            Record Cost
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Record Case Cost</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Cost Catalog Selection */}
          <div className="space-y-2">
            <Label>Select from Cost Catalog</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search costs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            
            {loadingCatalog ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <Select value={selectedCatalogId} onValueChange={handleCatalogSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a cost item..." />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {Object.entries(groupedItems).map(([category, items]) => (
                    <div key={category}>
                      <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground bg-muted/50">
                        {CATEGORY_LABELS[category] || category}
                      </div>
                      {items.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          <div className="flex items-center gap-2">
                            <span>{item.name}</span>
                            {(item.default_amount_cents || item.our_cost_cents) && (
                              <span className="text-muted-foreground text-xs">
                                ${((item.default_amount_cents || item.our_cost_cents || 0) / 100).toFixed(2)}
                              </span>
                            )}
                            <Badge 
                              variant={COST_TYPE_BADGES[item.cost_type]?.variant || "secondary"} 
                              className="text-[10px] px-1 py-0"
                            >
                              {COST_TYPE_BADGES[item.cost_type]?.label || item.cost_type}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </div>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Vendor */}
          <div className="space-y-2">
            <Label htmlFor="vendor">Vendor</Label>
            <Input
              id="vendor"
              value={formData.vendor}
              onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
              placeholder="e.g., LexisNexis, Court Clerk, Sheriff"
              required
            />
          </div>

          {/* Amount */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Amount ($)</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="0"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                placeholder="0.00"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="county">County (optional)</Label>
              <Input
                id="county"
                value={formData.county}
                onChange={(e) => setFormData({ ...formData, county: e.target.value })}
                placeholder="e.g., Wayne"
              />
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="E.g., LexisNexis employer search for John Doe"
              rows={2}
              required
            />
          </div>

          {/* Cost Recovery Type */}
          <div className="space-y-2">
            <Label>Cost Recovery Type</Label>
            <Select 
              value={formData.cost_recovery_type} 
              onValueChange={(value) => {
                const updates: Partial<typeof formData> = { cost_recovery_type: value };
                if (value === "internal") {
                  updates.billable_to_client = false;
                  updates.reimbursable_from_collection = false;
                } else if (value === "recoverable") {
                  updates.billable_to_client = false;
                  updates.reimbursable_from_collection = true;
                } else if (value === "client_billable") {
                  updates.billable_to_client = true;
                  updates.reimbursable_from_collection = false;
                }
                setFormData({ ...formData, ...updates });
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="internal">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-xs">Internal</Badge>
                    <span className="text-muted-foreground text-xs">Business expense, not recovered</span>
                  </div>
                </SelectItem>
                <SelectItem value="recoverable">
                  <div className="flex items-center gap-2">
                    <Badge variant="default" className="text-xs">Recoverable</Badge>
                    <span className="text-muted-foreground text-xs">Added to judgment, debtor pays</span>
                  </div>
                </SelectItem>
                <SelectItem value="client_billable">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">Client Billable</Badge>
                    <span className="text-muted-foreground text-xs">Billed to client directly</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Legacy checkboxes - kept for edge cases */}
          <div className="space-y-3 pt-2 border-t">
            <p className="text-xs text-muted-foreground">Fine-tune recovery options:</p>
            <div className="flex items-center gap-2">
              <Checkbox
                id="billable"
                checked={formData.billable_to_client}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, billable_to_client: checked as boolean })
                }
              />
              <Label htmlFor="billable" className="text-sm font-normal cursor-pointer">
                Billable to client
              </Label>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="reimbursable"
                checked={formData.reimbursable_from_collection}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, reimbursable_from_collection: checked as boolean })
                }
              />
              <Label htmlFor="reimbursable" className="text-sm font-normal cursor-pointer">
                Recoverable from collections
              </Label>
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? "Recording..." : "Record Cost"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
