import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Building2, Car, Home, Landmark, CheckCircle, AlertTriangle, Plus, DollarSign } from "lucide-react";
import { toast } from "sonner";

interface CaseAssetsTabProps {
  caseId: string;
}

import { Anchor, Bike, Tractor, Gem, Package } from "lucide-react";

const assetTypeIcons: Record<string, React.ElementType> = {
  employment: Building2,
  bank_account: Landmark,
  real_property: Home,
  vehicle: Car,
  boat: Anchor,
  motorcycle: Bike,
  atv: Bike,
  recreational_vehicle: Car,
  equipment: Tractor,
  jewelry: Gem,
  collectibles: Package,
  other: DollarSign,
};

export function CaseAssetsTab({ caseId }: CaseAssetsTabProps) {
  const queryClient = useQueryClient();
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newAsset, setNewAsset] = useState({
    asset_type: "employment",
    description: "",
    estimated_value: "",
    employer_name: "",
    bank_name: "",
    property_address: "",
  });

  const { data: assets, isLoading } = useQuery({
    queryKey: ["debtor-assets", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_assets")
        .select("*")
        .eq("case_id", caseId)
        .order("priority_score", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  const verifyMutation = useMutation({
    mutationFn: async ({ assetId, verified }: { assetId: string; verified: boolean }) => {
      const { error } = await supabase
        .from("debtor_assets")
        .update({ verified, verified_at: verified ? new Date().toISOString() : null })
        .eq("id", assetId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["debtor-assets", caseId] });
      toast.success("Asset status updated");
    },
    onError: () => toast.error("Failed to update asset"),
  });

  const exemptMutation = useMutation({
    mutationFn: async ({ assetId, exempt, reason }: { assetId: string; exempt: boolean; reason?: string }) => {
      const { error } = await supabase
        .from("debtor_assets")
        .update({ exempt, exemption_reason: reason })
        .eq("id", assetId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["debtor-assets", caseId] });
      toast.success("Exemption status updated");
    },
    onError: () => toast.error("Failed to update exemption"),
  });

  const addAssetMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("debtor_assets").insert({
        case_id: caseId,
        asset_type: newAsset.asset_type,
        description: newAsset.description || `${newAsset.asset_type} asset`,
        estimated_value: newAsset.estimated_value ? parseFloat(newAsset.estimated_value) : null,
        employer_name: newAsset.employer_name || null,
        bank_name: newAsset.bank_name || null,
        property_address: newAsset.property_address || null,
        verified: false,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["debtor-assets", caseId] });
      toast.success("Asset added");
      setAddDialogOpen(false);
      setNewAsset({ asset_type: "employment", description: "", estimated_value: "", employer_name: "", bank_name: "", property_address: "" });
    },
    onError: () => toast.error("Failed to add asset"),
  });

  const verifiedAssets = assets?.filter(a => a.verified) || [];
  const unverifiedAssets = assets?.filter(a => !a.verified) || [];
  const totalValue = verifiedAssets.reduce((sum, a) => sum + (a.estimated_value || 0), 0);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Assets</p>
                <p className="text-2xl font-bold">{assets?.length || 0}</p>
              </div>
              <DollarSign className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Verified</p>
                <p className="text-2xl font-bold text-green-600">{verifiedAssets.length}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Needs Verification</p>
                <p className="text-2xl font-bold text-yellow-600">{unverifiedAssets.length}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Est. Value</p>
                <p className="text-2xl font-bold">${totalValue.toLocaleString()}</p>
              </div>
              <DollarSign className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add Asset Button */}
      <div className="flex justify-end">
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Asset Manually
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Asset</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Asset Type</Label>
                <Select value={newAsset.asset_type} onValueChange={(v) => setNewAsset(p => ({ ...p, asset_type: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="employment">Employment/Wages</SelectItem>
                    <SelectItem value="bank_account">Bank Account</SelectItem>
                    <SelectItem value="real_property">Real Property</SelectItem>
                    <SelectItem value="vehicle">Vehicle (Car/Truck)</SelectItem>
                    <SelectItem value="boat">Boat/Watercraft</SelectItem>
                    <SelectItem value="motorcycle">Motorcycle</SelectItem>
                    <SelectItem value="atv">ATV/Four-Wheeler</SelectItem>
                    <SelectItem value="recreational_vehicle">RV/Camper</SelectItem>
                    <SelectItem value="equipment">Equipment (Business/Farm)</SelectItem>
                    <SelectItem value="jewelry">Jewelry/Watches</SelectItem>
                    <SelectItem value="collectibles">Collectibles/Art</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {newAsset.asset_type === "employment" && (
                <div>
                  <Label>Employer Name</Label>
                  <Input value={newAsset.employer_name} onChange={(e) => setNewAsset(p => ({ ...p, employer_name: e.target.value }))} />
                </div>
              )}
              
              {newAsset.asset_type === "bank_account" && (
                <div>
                  <Label>Bank Name</Label>
                  <Input value={newAsset.bank_name} onChange={(e) => setNewAsset(p => ({ ...p, bank_name: e.target.value }))} />
                </div>
              )}
              
              {newAsset.asset_type === "real_property" && (
                <div>
                  <Label>Property Address</Label>
                  <Input value={newAsset.property_address} onChange={(e) => setNewAsset(p => ({ ...p, property_address: e.target.value }))} />
                </div>
              )}

              <div>
                <Label>Description</Label>
                <Input value={newAsset.description} onChange={(e) => setNewAsset(p => ({ ...p, description: e.target.value }))} placeholder="Brief description" />
              </div>

              <div>
                <Label>Estimated Value ($)</Label>
                <Input type="number" value={newAsset.estimated_value} onChange={(e) => setNewAsset(p => ({ ...p, estimated_value: e.target.value }))} />
              </div>

              <Button onClick={() => addAssetMutation.mutate()} className="w-full">Add Asset</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Assets List */}
      <Card>
        <CardHeader>
          <CardTitle>Discovered Assets</CardTitle>
          <CardDescription>Review and verify assets before enforcement</CardDescription>
        </CardHeader>
        <CardContent>
          {assets && assets.length > 0 ? (
            <div className="space-y-4">
              {assets.map((asset) => {
                const Icon = assetTypeIcons[asset.asset_type] || DollarSign;
                return (
                  <div key={asset.id} className={`p-4 border rounded-lg ${asset.verified ? 'border-green-200 bg-green-50' : 'border-border'}`}>
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-full ${asset.verified ? 'bg-green-100' : 'bg-muted'}`}>
                          <Icon className={`h-5 w-5 ${asset.verified ? 'text-green-600' : 'text-muted-foreground'}`} />
                        </div>
                        <div>
                          <p className="font-medium">{asset.description}</p>
                          <p className="text-sm text-muted-foreground capitalize">{asset.asset_type.replace("_", " ")}</p>
                          {asset.employer_name && <p className="text-sm">Employer: {asset.employer_name}</p>}
                          {asset.bank_name && <p className="text-sm">Bank: {asset.bank_name}</p>}
                          {asset.property_address && <p className="text-sm">Address: {asset.property_address}</p>}
                          {asset.estimated_value && (
                            <p className="text-sm font-medium mt-1">Est. Value: ${asset.estimated_value.toLocaleString()}</p>
                          )}
                          <div className="flex gap-2 mt-2">
                            {asset.verified && <Badge variant="default">Verified</Badge>}
                            {asset.exempt && <Badge variant="destructive">Exempt</Badge>}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={asset.verified || false}
                            onCheckedChange={(checked) => verifyMutation.mutate({ assetId: asset.id, verified: checked })}
                          />
                          <Label className="text-sm">Verified</Label>
                        </div>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={asset.exempt || false}
                            onCheckedChange={(checked) => exemptMutation.mutate({ assetId: asset.id, exempt: checked, reason: checked ? "Manual exemption" : undefined })}
                          />
                          <Label className="text-sm">Exempt</Label>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <p>No assets discovered yet.</p>
              <p className="text-sm mt-2">Run intelligence searches or add assets manually.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
