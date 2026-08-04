import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { toast } from "sonner";
import { RolodexAutocomplete } from "@/components/rolodex/RolodexAutocomplete";
import type { RolodexOrganization } from "@/types/rolodex_types_uuid";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, AlertCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface Asset {
  id: string;
  case_id: string;
  asset_type: string;
  description: string;
  estimated_value: number | null;
  estimated_income: number | null;
  exempt: boolean;
  exemption_reason: string | null;
  verified: boolean;
  priority_score: number;
  employer_name?: string;
  bank_name?: string;
  property_address?: string;
  notes?: string;
  case: {
    case_number: string;
    debtor_name: string;
  };
}

interface MichiganExemption {
  type: string;
  limit: number;
  description: string;
}

const MICHIGAN_EXEMPTIONS: MichiganExemption[] = [
  { type: "homestead", limit: 45000, description: "Primary residence equity" },
  { type: "wage", limit: 0.75, description: "75% of disposable earnings (or 30x fed min wage/week, whichever is greater)" },
  { type: "vehicle", limit: 3775, description: "Motor vehicle equity" },
  { type: "household", limit: 4000, description: "Household goods, furniture, appliances" },
  { type: "tools", limit: 2500, description: "Tools of trade" },
  { type: "wildcard", limit: 1300, description: "Any property" },
];

export default function AssetDiscovery() {
  const navigate = useNavigate();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [cases, setCases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedCaseId, setSelectedCaseId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  
  // Form fields
  const [assetType, setAssetType] = useState("real_property");
  const [description, setDescription] = useState("");
  const [estimatedValue, setEstimatedValue] = useState("");
  const [estimatedIncome, setEstimatedIncome] = useState("");
  const [employerName, setEmployerName] = useState("");
  const [employerAddress, setEmployerAddress] = useState("");
  const [incomeFrequency, setIncomeFrequency] = useState("weekly");
  const [bankName, setBankName] = useState("");
  const [accountType, setAccountType] = useState("");
  const [accountLast4, setAccountLast4] = useState("");
  const [propertyAddress, setPropertyAddress] = useState("");
  const [isDwelling, setIsDwelling] = useState(false);
  const [isBusinessProperty, setIsBusinessProperty] = useState(false);
  const [notes, setNotes] = useState("");
  const [exempt, setExempt] = useState(false);
  const [exemptionReason, setExemptionReason] = useState("");
  const [showExemptionCalc, setShowExemptionCalc] = useState(false);
  
  // Rolodex selections
  const [selectedBank, setSelectedBank] = useState<RolodexOrganization | null>(null);
  const [selectedEmployer, setSelectedEmployer] = useState<RolodexOrganization | null>(null);

  useEffect(() => {
    fetchAssets();
    fetchActiveCases();
  }, []);

  const fetchAssets = async () => {
    try {
      const { data, error } = await supabase
        .from("debtor_assets")
        .select(`
          *,
          case:cases(case_number, debtor_name)
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setAssets(data || []);
    } catch (error) {
      console.error("Error fetching assets:", error);
      toast.error("Failed to load assets");
    } finally {
      setLoading(false);
    }
  };

  const fetchActiveCases = async () => {
    try {
      const { data, error } = await supabase
        .from("cases")
        .select("id, case_number, debtor_name")
        .in("status", ["active"])
        .order("case_number");

      if (error) throw error;
      setCases(data || []);
    } catch (error) {
      console.error("Error fetching cases:", error);
    }
  };

  const calculateExemption = () => {
    const value = parseFloat(estimatedValue) || 0;
    const income = parseFloat(estimatedIncome) || 0;
    
    let applicableExemptions: string[] = [];
    let isExempt = false;
    let reason = "";

    if (assetType === "real_property" && isDwelling) {
      if (value <= MICHIGAN_EXEMPTIONS[0].limit) {
        isExempt = true;
        applicableExemptions.push(`Homestead exemption (up to $${MICHIGAN_EXEMPTIONS[0].limit.toLocaleString()})`);
      } else {
        reason = `Equity exceeds homestead exemption by $${(value - MICHIGAN_EXEMPTIONS[0].limit).toLocaleString()}`;
      }
    }

    if (assetType === "wage_garnishment") {
      const minWage = 7.25;
      const weeklyMin = minWage * 40 * 0.25;
      const exemptPercent = income * 0.75;
      const exemptAmount = Math.max(exemptPercent, weeklyMin);
      applicableExemptions.push(`75% of disposable earnings exempt (minimum $${weeklyMin.toFixed(2)}/week)`);
      applicableExemptions.push(`Non-exempt amount: $${(income - exemptAmount).toFixed(2)} per period`);
    }

    if (assetType === "vehicle" && value <= MICHIGAN_EXEMPTIONS[2].limit) {
      isExempt = true;
      applicableExemptions.push(`Vehicle exemption (up to $${MICHIGAN_EXEMPTIONS[2].limit.toLocaleString()})`);
    }

    if (assetType === "personal_property" && value <= MICHIGAN_EXEMPTIONS[3].limit) {
      isExempt = true;
      applicableExemptions.push(`Household goods exemption (up to $${MICHIGAN_EXEMPTIONS[3].limit.toLocaleString()})`);
    }

    setExempt(isExempt);
    setExemptionReason(applicableExemptions.join("; ") || reason);
    setShowExemptionCalc(true);
  };

  const handleSubmit = async () => {
    if (!selectedCaseId || !description) {
      toast.error("Please select a case and provide a description");
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const assetData: any = {
        case_id: selectedCaseId,
        asset_type: assetType,
        description,
        estimated_value: estimatedValue ? parseFloat(estimatedValue) : null,
        estimated_income: estimatedIncome ? parseFloat(estimatedIncome) : null,
        exempt,
        exemption_reason: exemptionReason || null,
        notes: notes || null,
        created_by: user.id,
        verified: false,
        priority_score: 0,
      };

      // Add type-specific fields
      if (assetType === "wage_garnishment") {
        assetData.employer_name = employerName;
        assetData.employer_address = employerAddress;
        assetData.income_frequency = incomeFrequency;
      } else if (assetType === "bank_levy") {
        assetData.bank_name = bankName;
        assetData.account_type = accountType;
        assetData.account_number_last4 = accountLast4;
      } else if (assetType === "real_property") {
        assetData.property_address = propertyAddress;
        assetData.is_dwelling = isDwelling;
        assetData.is_business_property = isBusinessProperty;
      }

      const { data: newAsset, error } = await supabase
        .from("debtor_assets")
        .insert(assetData)
        .select()
        .single();

      if (error) throw error;

      // Link bank to asset via Rolodex if selected
      if (assetType === "bank_levy" && selectedBank) {
        const { error: linkErr } = await supabase
          .from("rolodex_org_roles")
          .insert({
            organization_id: selectedBank.id,
            related_type: "asset",
            related_id: newAsset.id,
            role: "bank_for",
            valid_from: new Date().toISOString().slice(0, 10),
          });

        if (linkErr) {
          console.warn("Bank link failed:", linkErr);
          toast.warning("Asset created, but bank link failed.");
        }
      }

      // Link employer to asset via Rolodex if selected
      if (assetType === "wage_garnishment" && selectedEmployer) {
        const { error: linkErr } = await supabase
          .from("rolodex_org_roles")
          .insert({
            organization_id: selectedEmployer.id,
            related_type: "asset",
            related_id: newAsset.id,
            role: "employer_of",
            valid_from: new Date().toISOString().slice(0, 10),
          });

        if (linkErr) {
          console.warn("Employer link failed:", linkErr);
          toast.warning("Asset created, but employer link failed.");
        }
      }

      toast.success("Asset added successfully");
      setIsDialogOpen(false);
      resetForm();
      fetchAssets();
    } catch (error: any) {
      console.error("Error adding asset:", error);
      toast.error(error.message || "Failed to add asset");
    }
  };

  const resetForm = () => {
    setSelectedCaseId("");
    setAssetType("real_property");
    setDescription("");
    setEstimatedValue("");
    setEstimatedIncome("");
    setEmployerName("");
    setEmployerAddress("");
    setBankName("");
    setAccountType("");
    setAccountLast4("");
    setPropertyAddress("");
    setIsDwelling(false);
    setIsBusinessProperty(false);
    setNotes("");
    setExempt(false);
    setExemptionReason("");
    setShowExemptionCalc(false);
    setSelectedBank(null);
    setSelectedEmployer(null);
  };

  const filteredAssets = assets.filter((asset) => {
    const search = searchQuery.toLowerCase();
    return (
      asset.case.case_number.toLowerCase().includes(search) ||
      asset.case.debtor_name.toLowerCase().includes(search) ||
      asset.asset_type.toLowerCase().includes(search) ||
      asset.description.toLowerCase().includes(search)
    );
  });

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Asset Discovery</h1>
          <Button onClick={() => setIsDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Asset
          </Button>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Michigan Exemption Reference</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {MICHIGAN_EXEMPTIONS.map((exemption) => (
                <div key={exemption.type} className="p-3 border rounded-lg">
                  <div className="font-semibold capitalize">{exemption.type}</div>
                  <div className="text-sm text-muted-foreground">{exemption.description}</div>
                  <div className="text-sm font-medium mt-1">
                    ${typeof exemption.limit === 'number' && exemption.limit < 1 
                      ? `${(exemption.limit * 100)}%` 
                      : exemption.limit.toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Discovered Assets</CardTitle>
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search assets..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-64"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Loading assets...</div>
            ) : filteredAssets.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No assets found. Add assets to begin enforcement analysis.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Case</TableHead>
                    <TableHead>Debtor</TableHead>
                    <TableHead>Asset Type</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Priority</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAssets.map((asset) => (
                    <TableRow key={asset.id}>
                      <TableCell className="font-mono">{asset.case.case_number}</TableCell>
                      <TableCell>{asset.case.debtor_name}</TableCell>
                      <TableCell className="capitalize">
                        {asset.asset_type.replace(/_/g, " ")}
                      </TableCell>
                      <TableCell>{asset.description}</TableCell>
                      <TableCell>
                        {asset.estimated_value
                          ? `$${asset.estimated_value.toLocaleString()}`
                          : asset.estimated_income
                          ? `$${asset.estimated_income.toLocaleString()}/period`
                          : "N/A"}
                      </TableCell>
                      <TableCell>
                        {asset.exempt ? (
                          <Badge variant="secondary">Exempt</Badge>
                        ) : asset.verified ? (
                          <Badge variant="default">Verified</Badge>
                        ) : (
                          <Badge variant="outline">Unverified</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={asset.priority_score > 70 ? "default" : "secondary"}>
                          {asset.priority_score}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Asset</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Case</Label>
              <Select value={selectedCaseId} onValueChange={setSelectedCaseId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select case" />
                </SelectTrigger>
                <SelectContent>
                  {cases.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.case_number} - {c.debtor_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Asset Type</Label>
              <Select value={assetType} onValueChange={setAssetType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="real_property">Real Property</SelectItem>
                  <SelectItem value="vehicle">Vehicle</SelectItem>
                  <SelectItem value="bank_levy">Bank Account</SelectItem>
                  <SelectItem value="wage_garnishment">Wage/Employment</SelectItem>
                  <SelectItem value="personal_property">Personal Property</SelectItem>
                  <SelectItem value="business_interest">Business Interest</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Description</Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief description of asset"
              />
            </div>

            {assetType === "wage_garnishment" ? (
              <>
                <div className="space-y-2">
                  <RolodexAutocomplete
                    type="employer"
                    label="Employer"
                    placeholder="Start typing employer name…"
                    onSelect={(org) => {
                      setSelectedEmployer(org);
                      setEmployerName(org.display_name || org.legal_name);
                      toast.success(`Employer selected: ${org.display_name || org.legal_name}`);
                    }}
                    onCreateNew={(name) => {
                      toast.message(`Use Quick Add dialog to create "${name}" if needed.`);
                    }}
                    showTags
                  />
                </div>
                <div>
                  <Label>Employer Address</Label>
                  <Input value={employerAddress} onChange={(e) => setEmployerAddress(e.target.value)} />
                </div>
                <div>
                  <Label>Estimated Income (per period)</Label>
                  <Input
                    type="number"
                    value={estimatedIncome}
                    onChange={(e) => setEstimatedIncome(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <Label>Income Frequency</Label>
                  <Select value={incomeFrequency} onValueChange={setIncomeFrequency}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="biweekly">Bi-weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            ) : assetType === "bank_levy" ? (
              <>
                <div className="space-y-2">
                  <RolodexAutocomplete
                    type="bank"
                    label="Bank (for this Asset)"
                    placeholder="Start typing bank name…"
                    onSelect={(org) => {
                      setSelectedBank(org);
                      setBankName(org.display_name || org.legal_name);
                      toast.success(`Selected bank: ${org.display_name || org.legal_name}`);
                    }}
                    onCreateNew={(name) => {
                      toast.message(`Use Quick Add dialog to create "${name}" if needed.`);
                    }}
                  />
                </div>
                <div>
                  <Label>Account Type</Label>
                  <Input value={accountType} onChange={(e) => setAccountType(e.target.value)} placeholder="e.g., Checking, Savings" />
                </div>
                <div>
                  <Label>Last 4 Digits of Account</Label>
                  <Input value={accountLast4} onChange={(e) => setAccountLast4(e.target.value)} maxLength={4} />
                </div>
                <div>
                  <Label>Estimated Balance</Label>
                  <Input
                    type="number"
                    value={estimatedValue}
                    onChange={(e) => setEstimatedValue(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              </>
            ) : assetType === "real_property" ? (
              <>
                <div>
                  <Label>Property Address</Label>
                  <Input value={propertyAddress} onChange={(e) => setPropertyAddress(e.target.value)} />
                </div>
                <div>
                  <Label>Estimated Value/Equity</Label>
                  <Input
                    type="number"
                    value={estimatedValue}
                    onChange={(e) => setEstimatedValue(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="dwelling"
                    checked={isDwelling}
                    onCheckedChange={(checked) => setIsDwelling(checked as boolean)}
                  />
                  <Label htmlFor="dwelling">Primary Dwelling (Homestead)</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="business"
                    checked={isBusinessProperty}
                    onCheckedChange={(checked) => setIsBusinessProperty(checked as boolean)}
                  />
                  <Label htmlFor="business">Business Property</Label>
                </div>
              </>
            ) : (
              <div>
                <Label>Estimated Value</Label>
                <Input
                  type="number"
                  value={estimatedValue}
                  onChange={(e) => setEstimatedValue(e.target.value)}
                  placeholder="0.00"
                />
              </div>
            )}

            <div>
              <Label>Notes</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Additional information, source of discovery, etc."
                rows={3}
              />
            </div>

            <Button type="button" variant="outline" onClick={calculateExemption} className="w-full">
              <AlertCircle className="h-4 w-4 mr-2" />
              Calculate Michigan Exemptions
            </Button>

            {showExemptionCalc && (
              <Alert>
                <AlertDescription>
                  <div className="font-semibold mb-2">
                    {exempt ? "Asset appears EXEMPT" : "Asset appears NON-EXEMPT"}
                  </div>
                  <div className="text-sm">{exemptionReason}</div>
                </AlertDescription>
              </Alert>
            )}

            <div className="flex items-center space-x-2">
              <Checkbox
                id="exempt"
                checked={exempt}
                onCheckedChange={(checked) => setExempt(checked as boolean)}
              />
              <Label htmlFor="exempt">Mark as Exempt</Label>
            </div>

            {exempt && (
              <div>
                <Label>Exemption Reason</Label>
                <Textarea
                  value={exemptionReason}
                  onChange={(e) => setExemptionReason(e.target.value)}
                  placeholder="Legal basis for exemption"
                  rows={2}
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>Add Asset</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
