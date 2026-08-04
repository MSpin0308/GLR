import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Edit, Trash2, Search, FileText, Zap, Scale, DollarSign, Calculator, Building2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";

interface CostItem {
  id: string;
  name: string;
  default_amount_cents: number;
  recoverable: boolean;
  jurisdiction_overrides: any;
  created_at: string;
  updated_at: string;
  category: string;
  cost_type: string;
  our_cost_cents: number;
  bill_to_debtor_cents: number;
  bill_to_client_cents: number;
  markup_type: string;
  markup_value: number;
}

const CATEGORIES = [
  { value: 'api_services', label: 'API & Search Services', icon: Search },
  { value: 'skip_trace', label: 'Skip Trace Services', icon: Zap },
  { value: 'filing_fees', label: 'Court/Filing Fees', icon: FileText },
  { value: 'enforcement', label: 'Enforcement Actions', icon: Scale },
  { value: 'other', label: 'Other', icon: DollarSign },
];

const COST_TYPES = [
  { value: 'internal_only', label: 'Internal Only', description: 'Deduct from assignee share - not billed', color: 'bg-muted text-muted-foreground' },
  { value: 'debtor_recoverable', label: 'Debtor Recoverable', description: 'Add to judgment - reimbursed first', color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' },
  { value: 'client_billable', label: 'Client Billable', description: 'Charge to client (rare)', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' },
];

const MARKUP_TYPES = [
  { value: 'none', label: 'No Markup' },
  { value: 'fixed', label: 'Fixed Amount' },
  { value: 'multiplier', label: 'Multiplier' },
];

export default function CostCatalog() {
  const [costs, setCosts] = useState<CostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCost, setEditingCost] = useState<CostItem | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [formData, setFormData] = useState({
    name: "",
    category: "api_services",
    cost_type: "internal_only",
    our_cost: "",
    bill_to_debtor: "",
    bill_to_client: "",
    markup_type: "none",
    markup_value: "",
  });

  useEffect(() => {
    fetchCosts();
  }, []);

  const fetchCosts = async () => {
    const { data, error } = await supabase
      .from("cost_catalog")
      .select("*")
      .order("category", { ascending: true })
      .order("name", { ascending: true });

    if (error) {
      toast.error("Failed to load cost catalog");
      console.error(error);
    } else {
      setCosts(data || []);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const ourCostCents = Math.round(parseFloat(formData.our_cost || "0") * 100);
    const billToDebtorCents = Math.round(parseFloat(formData.bill_to_debtor || "0") * 100);
    const billToClientCents = Math.round(parseFloat(formData.bill_to_client || "0") * 100);
    const markupValue = parseFloat(formData.markup_value || "0");

    // Calculate default_amount_cents based on type
    let defaultAmountCents = ourCostCents;
    if (formData.cost_type === 'debtor_recoverable') {
      defaultAmountCents = billToDebtorCents;
    } else if (formData.cost_type === 'client_billable') {
      defaultAmountCents = billToClientCents;
    } else if (formData.markup_type === 'fixed') {
      defaultAmountCents = Math.round(markupValue * 100);
    } else if (formData.markup_type === 'multiplier') {
      defaultAmountCents = Math.round(ourCostCents * markupValue);
    }

    const costData = {
      name: formData.name,
      category: formData.category,
      cost_type: formData.cost_type,
      our_cost_cents: ourCostCents,
      bill_to_debtor_cents: billToDebtorCents,
      bill_to_client_cents: billToClientCents,
      markup_type: formData.markup_type,
      markup_value: markupValue,
      default_amount_cents: defaultAmountCents,
      recoverable: formData.cost_type === 'debtor_recoverable',
    };

    if (editingCost) {
      const { error } = await supabase
        .from("cost_catalog")
        .update(costData)
        .eq("id", editingCost.id);

      if (error) {
        toast.error("Failed to update cost item");
        console.error(error);
      } else {
        toast.success("Cost item updated");
        fetchCosts();
        resetForm();
      }
    } else {
      const { error } = await supabase.from("cost_catalog").insert(costData);

      if (error) {
        toast.error("Failed to create cost item");
        console.error(error);
      } else {
        toast.success("Cost item created");
        fetchCosts();
        resetForm();
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this cost item?")) return;

    const { error } = await supabase.from("cost_catalog").delete().eq("id", id);

    if (error) {
      toast.error("Failed to delete cost item");
      console.error(error);
    } else {
      toast.success("Cost item deleted");
      fetchCosts();
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      category: "api_services",
      cost_type: "internal_only",
      our_cost: "",
      bill_to_debtor: "",
      bill_to_client: "",
      markup_type: "none",
      markup_value: "",
    });
    setEditingCost(null);
    setDialogOpen(false);
  };

  const openEditDialog = (cost: CostItem) => {
    setEditingCost(cost);
    setFormData({
      name: cost.name,
      category: cost.category || "other",
      cost_type: cost.cost_type || "internal_only",
      our_cost: (cost.our_cost_cents / 100).toFixed(2),
      bill_to_debtor: (cost.bill_to_debtor_cents / 100).toFixed(2),
      bill_to_client: (cost.bill_to_client_cents / 100).toFixed(2),
      markup_type: cost.markup_type || "none",
      markup_value: cost.markup_value?.toString() || "",
    });
    setDialogOpen(true);
  };

  const getCostTypeBadge = (type: string) => {
    const typeConfig = COST_TYPES.find(t => t.value === type);
    if (!typeConfig) return <Badge variant="outline">Unknown</Badge>;
    return (
      <Badge className={typeConfig.color}>
        {type === 'internal_only' ? 'INTERNAL' : type === 'debtor_recoverable' ? 'RECOVERABLE' : 'CLIENT-BILLABLE'}
      </Badge>
    );
  };

  const getCategoryIcon = (category: string) => {
    const cat = CATEGORIES.find(c => c.value === category);
    if (!cat) return <DollarSign className="h-4 w-4" />;
    const Icon = cat.icon;
    return <Icon className="h-4 w-4" />;
  };

  const filteredCosts = selectedCategory === "all" 
    ? costs 
    : costs.filter(c => c.category === selectedCategory);

  // Calculate summary stats
  const internalCosts = costs.filter(c => c.cost_type === 'internal_only');
  const recoverableCosts = costs.filter(c => c.cost_type === 'debtor_recoverable');
  const clientBillableCosts = costs.filter(c => c.cost_type === 'client_billable');

  if (loading) {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Cost Catalog</h1>
            <p className="text-muted-foreground">Central hub for all service costs and pricing</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => setEditingCost(null)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Cost
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingCost ? "Edit Cost Item" : "New Cost Item"}
                </DialogTitle>
                <DialogDescription>
                  Define cost classification and pricing for commission calculation
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="name">Cost Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="e.g., Sheriff Levy Fee"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="category">Category</Label>
                  <Select 
                    value={formData.category}
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map(cat => (
                        <SelectItem key={cat.value} value={cat.value}>
                          <div className="flex items-center gap-2">
                            <cat.icon className="h-4 w-4" />
                            {cat.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Cost Type Classification</Label>
                  <RadioGroup
                    value={formData.cost_type}
                    onValueChange={(value: 'internal_only' | 'debtor_recoverable' | 'client_billable') => 
                      setFormData({ ...formData, cost_type: value })
                    }
                    className="mt-2 space-y-2"
                  >
                    {COST_TYPES.map(type => (
                      <div key={type.value} className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50">
                        <RadioGroupItem value={type.value} id={type.value} />
                        <Label htmlFor={type.value} className="flex-1 cursor-pointer">
                          <div className="font-medium">{type.label}</div>
                          <div className="text-xs text-muted-foreground">{type.description}</div>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>

                <div>
                  <Label htmlFor="our_cost">Our Cost ($)</Label>
                  <Input
                    id="our_cost"
                    type="number"
                    step="0.01"
                    value={formData.our_cost}
                    onChange={(e) =>
                      setFormData({ ...formData, our_cost: e.target.value })
                    }
                    placeholder="0.00"
                    required
                  />
                  <p className="text-xs text-muted-foreground mt-1">What we actually pay for this service</p>
                </div>

                {formData.cost_type === 'internal_only' && (
                  <div className="space-y-4 p-4 bg-muted/50 rounded-lg">
                    <div>
                      <Label>Markup Type</Label>
                      <Select 
                        value={formData.markup_type}
                        onValueChange={(value: 'none' | 'fixed' | 'multiplier') => 
                          setFormData({ ...formData, markup_type: value })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {MARKUP_TYPES.map(type => (
                            <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {formData.markup_type !== 'none' && (
                      <div>
                        <Label htmlFor="markup_value">
                          {formData.markup_type === 'fixed' ? 'Fixed Bill Amount ($)' : 'Multiplier'}
                        </Label>
                        <Input
                          id="markup_value"
                          type="number"
                          step={formData.markup_type === 'fixed' ? '0.01' : '0.1'}
                          value={formData.markup_value}
                          onChange={(e) =>
                            setFormData({ ...formData, markup_value: e.target.value })
                          }
                          placeholder={formData.markup_type === 'fixed' ? '25.00' : '5'}
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          {formData.markup_type === 'fixed' 
                            ? 'Flat amount charged regardless of our cost'
                            : 'Multiply our cost by this value'}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {formData.cost_type === 'debtor_recoverable' && (
                  <div>
                    <Label htmlFor="bill_to_debtor">Bill to Debtor ($)</Label>
                    <Input
                      id="bill_to_debtor"
                      type="number"
                      step="0.01"
                      value={formData.bill_to_debtor}
                      onChange={(e) =>
                        setFormData({ ...formData, bill_to_debtor: e.target.value })
                      }
                      placeholder="0.00"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Amount added to judgment balance</p>
                  </div>
                )}

                {formData.cost_type === 'client_billable' && (
                  <div>
                    <Label htmlFor="bill_to_client">Bill to Client ($)</Label>
                    <Input
                      id="bill_to_client"
                      type="number"
                      step="0.01"
                      value={formData.bill_to_client}
                      onChange={(e) =>
                        setFormData({ ...formData, bill_to_client: e.target.value })
                      }
                      placeholder="0.00"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Amount charged directly to client</p>
                  </div>
                )}

                <div className="flex gap-4 pt-4 border-t">
                  <Button type="submit" className="flex-1">
                    {editingCost ? "Update" : "Create"}
                  </Button>
                  <Button type="button" variant="outline" onClick={resetForm}>
                    Cancel
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Items</CardTitle>
              <Calculator className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{costs.length}</div>
            </CardContent>
          </Card>

          <Card className="border-muted">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Internal Costs</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{internalCosts.length}</div>
              <p className="text-xs text-muted-foreground">Deducted from share</p>
            </CardContent>
          </Card>

          <Card className="border-green-200 dark:border-green-800">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-green-700 dark:text-green-400">Recoverable</CardTitle>
              <Scale className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-700 dark:text-green-400">{recoverableCosts.length}</div>
              <p className="text-xs text-muted-foreground">Added to judgment</p>
            </CardContent>
          </Card>

          <Card className="border-blue-200 dark:border-blue-800">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-blue-700 dark:text-blue-400">Client Billable</CardTitle>
              <Building2 className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-700 dark:text-blue-400">{clientBillableCosts.length}</div>
              <p className="text-xs text-muted-foreground">Charged to client</p>
            </CardContent>
          </Card>
        </div>

        {/* Category Tabs */}
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            {CATEGORIES.map(cat => (
              <TabsTrigger key={cat.value} value={cat.value} className="gap-2">
                <cat.icon className="h-4 w-4" />
                {cat.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value={selectedCategory} className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>
                  {selectedCategory === "all" ? "All Cost Items" : CATEGORIES.find(c => c.value === selectedCategory)?.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Our Cost</TableHead>
                      <TableHead className="text-right">Bill Amount</TableHead>
                      <TableHead>Markup</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCosts.map((cost) => {
                      let billAmount = cost.our_cost_cents;
                      if (cost.cost_type === 'debtor_recoverable') {
                        billAmount = cost.bill_to_debtor_cents;
                      } else if (cost.cost_type === 'client_billable') {
                        billAmount = cost.bill_to_client_cents;
                      } else if (cost.markup_type === 'fixed') {
                        billAmount = Math.round(cost.markup_value * 100);
                      } else if (cost.markup_type === 'multiplier') {
                        billAmount = Math.round(cost.our_cost_cents * cost.markup_value);
                      }

                      return (
                        <TableRow key={cost.id}>
                          <TableCell className="font-medium">{cost.name}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {getCategoryIcon(cost.category)}
                              <span className="text-sm text-muted-foreground">
                                {CATEGORIES.find(c => c.value === cost.category)?.label || cost.category}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>{getCostTypeBadge(cost.cost_type)}</TableCell>
                          <TableCell className="text-right font-mono">
                            ${(cost.our_cost_cents / 100).toFixed(2)}
                          </TableCell>
                          <TableCell className="text-right font-mono font-semibold">
                            ${(billAmount / 100).toFixed(2)}
                          </TableCell>
                          <TableCell>
                            {cost.markup_type === 'none' ? (
                              <span className="text-muted-foreground">—</span>
                            ) : cost.markup_type === 'fixed' ? (
                              <Badge variant="outline">Fixed ${cost.markup_value}</Badge>
                            ) : (
                              <Badge variant="outline">{cost.markup_value}x</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEditDialog(cost)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(cost.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {filteredCosts.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                          No cost items in this category
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Commission Integration Note */}
        <Card className="bg-muted/50">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <Calculator className="h-6 w-6 text-primary mt-1" />
              <div>
                <h4 className="font-semibold">Commission Integration</h4>
                <p className="text-sm text-muted-foreground mt-1">
                  Costs are automatically integrated into commission calculations:
                </p>
                <ul className="text-sm text-muted-foreground mt-2 space-y-1 list-disc list-inside">
                  <li><strong>Internal costs</strong> are deducted from your share before commission split</li>
                  <li><strong>Recoverable costs</strong> are reimbursed first from collections, then commission applies</li>
                  <li><strong>Client-billable costs</strong> are charged separately to the client</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}