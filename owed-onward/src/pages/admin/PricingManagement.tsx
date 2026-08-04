import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { DollarSign, TrendingUp, Users, Building2, Plus, Edit, Trash2, Settings } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CommissionOverrideDialog } from "@/components/CommissionOverrideDialog";

interface PricingPlan {
  id: string;
  name: string;
  tier_min: number;
  tier_max: number | null;
  share_percent: number;
  effective_date: string;
  is_active: boolean;
  created_at: string;
}

interface Organization {
  id: string;
  name: string;
  contact_email: string;
  contract_type?: string;
  commission_override?: number;
  commission_notes?: string;
  accepted_cases: number;
  current_tier?: PricingPlan;
  commission_rate?: number;
}

export default function PricingManagement() {
  const navigate = useNavigate();
  const [pricingPlans, setPricingPlans] = useState<PricingPlan[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPlanDialog, setShowPlanDialog] = useState(false);
  const [editingPlan, setEditingPlan] = useState<PricingPlan | null>(null);
  const [showCommissionDialog, setShowCommissionDialog] = useState(false);
  const [editingOrg, setEditingOrg] = useState<Organization | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    tier_min: 1,
    tier_max: null as number | null,
    share_percent: 50,
    effective_date: new Date().toISOString().split('T')[0],
    is_active: true,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch pricing plans FIRST, then organizations (to avoid race condition)
      await fetchPricingPlans();
      await fetchOrganizations();
    } finally {
      setLoading(false);
    }
  };

  const fetchPricingPlans = async () => {
    const { data, error } = await supabase
      .from('pricing_plans')
      .select('*')
      .order('tier_min', { ascending: true });

    if (error) {
      toast.error('Failed to load pricing plans');
      console.error(error);
      return;
    }

    setPricingPlans(data || []);
  };

  const fetchOrganizations = async () => {
    // Get all organizations
    const { data: orgs, error: orgsError } = await supabase
      .from('organizations')
      .select('id, name, contact_email, contract_type, commission_override, commission_notes')
      .order('name', { ascending: true });

    if (orgsError) {
      toast.error('Failed to load organizations');
      console.error(orgsError);
      return;
    }

    // For each organization, get accepted case count
    const orgsWithCases = await Promise.all(
      (orgs || []).map(async (org) => {
        const { count } = await supabase
          .from('cases')
          .select('*', { count: 'exact', head: true })
          .eq('organization_id', org.id)
          .in('status', ['contract_pending', 'contract_signed', 'active', 'legal_action', 'settled']);

        // Calculate current tier
        const acceptedCases = count || 0;
        const activePlans = pricingPlans.filter(p => p.is_active);
        let currentTier = activePlans[0]; // Default to first tier

        for (const plan of activePlans) {
          if (acceptedCases >= plan.tier_min && 
              (plan.tier_max === null || acceptedCases <= plan.tier_max)) {
            currentTier = plan;
            break;
          }
        }

        return {
          ...org,
          accepted_cases: acceptedCases,
          current_tier: currentTier,
          commission_rate: currentTier?.share_percent,
        };
      })
    );

    setOrganizations(orgsWithCases);
  };

  const handleSavePlan = async () => {
    try {
      if (editingPlan) {
        // Update existing plan
        const { error } = await supabase
          .from('pricing_plans')
          .update({
            name: formData.name,
            tier_min: formData.tier_min,
            tier_max: formData.tier_max,
            share_percent: formData.share_percent,
            effective_date: formData.effective_date,
            is_active: formData.is_active,
          })
          .eq('id', editingPlan.id);

        if (error) throw error;
        toast.success('Pricing plan updated');
      } else {
        // Create new plan
        const { error } = await supabase
          .from('pricing_plans')
          .insert({
            name: formData.name,
            tier_min: formData.tier_min,
            tier_max: formData.tier_max,
            share_percent: formData.share_percent,
            effective_date: formData.effective_date,
            is_active: formData.is_active,
          });

        if (error) throw error;
        toast.success('Pricing plan created');
      }

      setShowPlanDialog(false);
      setEditingPlan(null);
      resetForm();
      fetchData();
    } catch (error: any) {
      console.error('Error saving plan:', error);
      toast.error(error.message || 'Failed to save pricing plan');
    }
  };

  const handleDeletePlan = async (planId: string) => {
    if (!confirm('Are you sure you want to delete this pricing plan?')) return;

    try {
      const { error } = await supabase
        .from('pricing_plans')
        .delete()
        .eq('id', planId);

      if (error) throw error;
      toast.success('Pricing plan deleted');
      fetchData();
    } catch (error: any) {
      console.error('Error deleting plan:', error);
      toast.error(error.message || 'Failed to delete pricing plan');
    }
  };

  const handleEditPlan = (plan: PricingPlan) => {
    setEditingPlan(plan);
    setFormData({
      name: plan.name,
      tier_min: plan.tier_min,
      tier_max: plan.tier_max,
      share_percent: plan.share_percent,
      effective_date: plan.effective_date,
      is_active: plan.is_active,
    });
    setShowPlanDialog(true);
  };

  const resetForm = () => {
    setFormData({
      name: "",
      tier_min: 1,
      tier_max: null,
      share_percent: 50,
      effective_date: new Date().toISOString().split('T')[0],
      is_active: true,
    });
  };

  const handleNewPlan = () => {
    setEditingPlan(null);
    resetForm();
    setShowPlanDialog(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold mb-6">Pricing & Commission Management</h1>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Commissions, Pricing & Interest</h1>
          <p className="text-muted-foreground mt-1">Commission tiers, pricing plans, and state interest rules</p>
          <p className="text-muted-foreground">Manage tiered pricing plans and client commission rates</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Plans</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pricingPlans.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Active Plans</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {pricingPlans.filter(p => p.is_active).length}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Organizations</CardTitle>
              <Building2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{organizations.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Avg Commission</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {organizations.length > 0
                  ? (organizations.reduce((sum, o) => sum + (o.commission_rate || 0), 0) / organizations.length).toFixed(1)
                  : 0}%
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Pricing Plans Section */}
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>Pricing Plans</CardTitle>
              <Button onClick={handleNewPlan}>
                <Plus className="h-4 w-4 mr-2" />
                New Plan
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Tier Range</TableHead>
                  <TableHead>Commission</TableHead>
                  <TableHead>Effective Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pricingPlans.map((plan) => (
                  <TableRow key={plan.id}>
                    <TableCell className="font-medium">{plan.name}</TableCell>
                    <TableCell>
                      {plan.tier_min} - {plan.tier_max || '∞'} cases
                    </TableCell>
                    <TableCell>{plan.share_percent}%</TableCell>
                    <TableCell>{new Date(plan.effective_date).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Badge variant={plan.is_active ? "default" : "secondary"}>
                        {plan.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEditPlan(plan)}
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDeletePlan(plan.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Organizations Section */}
        <Card>
          <CardHeader>
            <CardTitle>Organization Commission Rates</CardTitle>
            <p className="text-sm text-muted-foreground">
              Commission tiers based on active cases (excludes contract_pending and contract_signed statuses)
            </p>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Organization</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Contract Type</TableHead>
                  <TableHead>
                    <div className="flex flex-col">
                      <span>Active Cases</span>
                      <span className="text-xs font-normal text-muted-foreground">
                        (active, legal_action, settled)
                      </span>
                    </div>
                  </TableHead>
                  <TableHead>Current Tier</TableHead>
                  <TableHead>Commission Rate</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {organizations.map((org) => (
                  <TableRow key={org.id}>
                    <TableCell className="font-medium">{org.name}</TableCell>
                    <TableCell>{org.contact_email}</TableCell>
                    <TableCell>
                      {org.contract_type === 'master_agreement' ? (
                        <Badge variant="default">Master Agreement</Badge>
                      ) : (
                        <Badge variant="outline">Standard</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{org.accepted_cases}</Badge>
                    </TableCell>
                    <TableCell>{org.current_tier?.name || 'N/A'}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-primary">
                          {org.commission_rate}%
                        </span>
                        {org.commission_override && (
                          <Badge variant="secondary" className="text-xs">Override</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingOrg(org);
                          setShowCommissionDialog(true);
                        }}
                      >
                        <Settings className="h-3 w-3 mr-1" />
                        Override
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {organizations.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      No organizations found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Plan Dialog */}
        <Dialog open={showPlanDialog} onOpenChange={setShowPlanDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingPlan ? 'Edit Pricing Plan' : 'New Pricing Plan'}
              </DialogTitle>
              <DialogDescription>
                {editingPlan 
                  ? 'Update the pricing plan details' 
                  : 'Create a new pricing tier for organizations'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Plan Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Base50, Premium40"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="tier_min">Min Cases</Label>
                  <Input
                    id="tier_min"
                    type="number"
                    min="0"
                    value={formData.tier_min}
                    onChange={(e) => setFormData({ ...formData, tier_min: parseInt(e.target.value) })}
                  />
                </div>
                <div>
                  <Label htmlFor="tier_max">Max Cases</Label>
                  <Input
                    id="tier_max"
                    type="number"
                    min="0"
                    value={formData.tier_max || ''}
                    onChange={(e) => setFormData({ 
                      ...formData, 
                      tier_max: e.target.value ? parseInt(e.target.value) : null 
                    })}
                    placeholder="∞"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="share_percent">Commission Rate (%)</Label>
                <Input
                  id="share_percent"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={formData.share_percent}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    share_percent: parseFloat(e.target.value) 
                  })}
                />
              </div>

              <div>
                <Label htmlFor="effective_date">Effective Date</Label>
                <Input
                  id="effective_date"
                  type="date"
                  value={formData.effective_date}
                  onChange={(e) => setFormData({ ...formData, effective_date: e.target.value })}
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label htmlFor="is_active">Active</Label>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowPlanDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleSavePlan}>
                {editingPlan ? 'Update Plan' : 'Create Plan'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Commission Override Dialog */}
        <CommissionOverrideDialog
          organization={editingOrg}
          isOpen={showCommissionDialog}
          onClose={() => {
            setShowCommissionDialog(false);
            setEditingOrg(null);
          }}
          onSuccess={fetchData}
        />
      </div>
    </DashboardLayout>
  );
}
