import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Edit, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface InterestRule {
  id: string;
  state: string;
  jurisdiction: string | null;
  annual_rate: number;
  compound_frequency: string;
  interest_on_costs_allowed: boolean;
  effective_start: string;
  effective_end: string | null;
  is_active: boolean;
  notes: string | null;
}

export default function InterestRules() {
  const [rules, setRules] = useState<InterestRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<InterestRule | null>(null);
  const [formData, setFormData] = useState({
    state: "",
    jurisdiction: "",
    annual_rate: "",
    compound_frequency: "simple",
    interest_on_costs_allowed: false,
    effective_start: new Date().toISOString().split("T")[0],
    effective_end: "",
    is_active: true,
    notes: "",
  });

  useEffect(() => {
    fetchRules();
  }, []);

  const fetchRules = async () => {
    const { data, error } = await supabase
      .from("interest_rules")
      .select("*")
      .order("state", { ascending: true });

    if (error) {
      toast.error("Failed to load interest rules");
      console.error(error);
    } else {
      setRules(data || []);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const ruleData = {
      state: formData.state,
      jurisdiction: formData.jurisdiction || null,
      annual_rate: parseFloat(formData.annual_rate),
      compound_frequency: formData.compound_frequency,
      interest_on_costs_allowed: formData.interest_on_costs_allowed,
      effective_start: formData.effective_start,
      effective_end: formData.effective_end || null,
      is_active: formData.is_active,
      notes: formData.notes || null,
    };

    if (editingRule) {
      const { error } = await supabase
        .from("interest_rules")
        .update(ruleData)
        .eq("id", editingRule.id);

      if (error) {
        toast.error("Failed to update interest rule");
        console.error(error);
      } else {
        toast.success("Interest rule updated");
        fetchRules();
        resetForm();
      }
    } else {
      const { error } = await supabase.from("interest_rules").insert(ruleData);

      if (error) {
        toast.error("Failed to create interest rule");
        console.error(error);
      } else {
        toast.success("Interest rule created");
        fetchRules();
        resetForm();
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this interest rule?")) return;

    const { error } = await supabase.from("interest_rules").delete().eq("id", id);

    if (error) {
      toast.error("Failed to delete interest rule");
      console.error(error);
    } else {
      toast.success("Interest rule deleted");
      fetchRules();
    }
  };

  const resetForm = () => {
    setFormData({
      state: "",
      jurisdiction: "",
      annual_rate: "",
      compound_frequency: "simple",
      interest_on_costs_allowed: false,
      effective_start: new Date().toISOString().split("T")[0],
      effective_end: "",
      is_active: true,
      notes: "",
    });
    setEditingRule(null);
    setDialogOpen(false);
  };

  const openEditDialog = (rule: InterestRule) => {
    setEditingRule(rule);
    setFormData({
      state: rule.state,
      jurisdiction: rule.jurisdiction || "",
      annual_rate: rule.annual_rate.toString(),
      compound_frequency: rule.compound_frequency,
      interest_on_costs_allowed: rule.interest_on_costs_allowed,
      effective_start: rule.effective_start,
      effective_end: rule.effective_end || "",
      is_active: rule.is_active,
      notes: rule.notes || "",
    });
    setDialogOpen(true);
  };

  if (loading) {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Interest Rules</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => setEditingRule(null)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Rule
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingRule ? "Edit Interest Rule" : "New Interest Rule"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="state">State Code</Label>
                  <Input
                    id="state"
                    value={formData.state}
                    onChange={(e) =>
                      setFormData({ ...formData, state: e.target.value })
                    }
                    placeholder="MI"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="jurisdiction">Jurisdiction (Optional)</Label>
                  <Input
                    id="jurisdiction"
                    value={formData.jurisdiction}
                    onChange={(e) =>
                      setFormData({ ...formData, jurisdiction: e.target.value })
                    }
                    placeholder="Wayne County"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="annual_rate">Annual Rate %</Label>
                  <Input
                    id="annual_rate"
                    type="number"
                    step="0.01"
                    value={formData.annual_rate}
                    onChange={(e) =>
                      setFormData({ ...formData, annual_rate: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="compound_frequency">Compounding</Label>
                  <Select
                    value={formData.compound_frequency}
                    onValueChange={(value) =>
                      setFormData({ ...formData, compound_frequency: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="simple">Simple</SelectItem>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="annual">Annual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="effective_start">Effective Start</Label>
                  <Input
                    id="effective_start"
                    type="date"
                    value={formData.effective_start}
                    onChange={(e) =>
                      setFormData({ ...formData, effective_start: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="effective_end">Effective End (Optional)</Label>
                  <Input
                    id="effective_end"
                    type="date"
                    value={formData.effective_end}
                    onChange={(e) =>
                      setFormData({ ...formData, effective_end: e.target.value })
                    }
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="notes">Notes</Label>
                <Input
                  id="notes"
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  placeholder="Additional information..."
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="interest_on_costs_allowed"
                  checked={formData.interest_on_costs_allowed}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      interest_on_costs_allowed: e.target.checked,
                    })
                  }
                />
                <Label htmlFor="interest_on_costs_allowed">
                  Interest on Costs Allowed
                </Label>
              </div>
              <div className="flex gap-4">
                <Button type="submit">
                  {editingRule ? "Update" : "Create"}
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Active Interest Rules</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>State</TableHead>
                <TableHead>Jurisdiction</TableHead>
                <TableHead>Rate</TableHead>
                <TableHead>Compounding</TableHead>
                <TableHead>Interest on Costs</TableHead>
                <TableHead>Effective Period</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rules.map((rule) => (
                <TableRow key={rule.id}>
                  <TableCell className="font-medium">{rule.state}</TableCell>
                  <TableCell>{rule.jurisdiction || "—"}</TableCell>
                  <TableCell>{rule.annual_rate}%</TableCell>
                  <TableCell>{rule.compound_frequency}</TableCell>
                  <TableCell>
                    {rule.interest_on_costs_allowed ? "Yes" : "No"}
                  </TableCell>
                  <TableCell>
                    {rule.effective_start}
                    {rule.effective_end ? ` — ${rule.effective_end}` : " — Present"}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDialog(rule)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(rule.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
    </DashboardLayout>
  );
}
