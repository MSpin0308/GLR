import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Building2, FileText, CheckCircle, Info } from "lucide-react";

export default function OrganizationContractType() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasOrganization, setHasOrganization] = useState(false);
  const [contractType, setContractType] = useState<"standard" | "master_agreement">("standard");

  useEffect(() => {
    checkOrganization();
  }, []);

  const checkOrganization = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }

      // Check if user already has an organization
      const { data: orgMember } = await supabase
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (orgMember) {
        setHasOrganization(true);
        navigate("/creditor");
        return;
      }
    } catch (error: any) {
      console.error("Error checking organization:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Store selection in sessionStorage for organization creation
      sessionStorage.setItem("selected_contract_type", contractType);

      toast.success("Contract type selected");
      navigate("/creditor/organization");
    } catch (error: any) {
      console.error("Error saving contract type:", error);
      toast.error("Failed to save selection");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (hasOrganization) {
    return null;
  }

  return (
    <div className="container mx-auto py-12 max-w-4xl">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2">Choose Your Contract Type</h1>
        <p className="text-muted-foreground">
          Select the type of agreement that best fits your needs
        </p>
      </div>

      <div className="grid gap-6">
        <RadioGroup value={contractType} onValueChange={(value: "standard" | "master_agreement") => setContractType(value)}>
          {/* Standard Contract */}
          <Card className={contractType === "standard" ? "border-primary" : ""}>
            <CardContent className="pt-6">
              <div className="flex items-start space-x-4">
                <RadioGroupItem value="standard" id="standard" className="mt-1" />
                <div className="flex-1">
                  <Label htmlFor="standard" className="text-lg font-semibold cursor-pointer flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Standard Pricing (Per-Case)
                  </Label>
                  <p className="text-sm text-muted-foreground mt-2">
                    Submit cases individually or in batches. Each case is reviewed and approved separately.
                    Commission rates are tier-based on your total active cases.
                  </p>
                  
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle className="h-4 w-4 text-primary" />
                      <span>Flexible case submission</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle className="h-4 w-4 text-primary" />
                      <span>Individual case approval</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle className="h-4 w-4 text-primary" />
                      <span>Commission rate improves as you submit more cases</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle className="h-4 w-4 text-primary" />
                      <span>Best for: 1-34 cases or testing our service</span>
                    </div>
                  </div>

                  <Alert className="mt-4">
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Pricing Tiers:</strong> 50% (1-9 cases), 45% (10-19 cases), 40% (20-34 cases), 35% (35+ cases)
                    </AlertDescription>
                  </Alert>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Master Agreement */}
          <Card className={contractType === "master_agreement" ? "border-primary" : ""}>
            <CardContent className="pt-6">
              <div className="flex items-start space-x-4">
                <RadioGroupItem value="master_agreement" id="master_agreement" className="mt-1" />
                <div className="flex-1">
                  <Label htmlFor="master_agreement" className="text-lg font-semibold cursor-pointer flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    High-Volume Master Agreement
                  </Label>
                  <p className="text-sm text-muted-foreground mt-2">
                    For organizations with ongoing judgment collection needs. Sign one master agreement,
                    then submit cases as needed. Custom commission rates negotiated upfront.
                  </p>
                  
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle className="h-4 w-4 text-primary" />
                      <span>One-time master agreement signing</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle className="h-4 w-4 text-primary" />
                      <span>Ongoing case submission throughout the year</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle className="h-4 w-4 text-primary" />
                      <span>Negotiated commission rate for all cases</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle className="h-4 w-4 text-primary" />
                      <span>Best for: 35+ cases per year or exclusive partnership</span>
                    </div>
                  </div>

                  <Alert className="mt-4">
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Custom Pricing:</strong> Work directly with our team to negotiate commission rates based on your expected volume.
                      We still review and approve each case individually to ensure collectibility.
                    </AlertDescription>
                  </Alert>
                </div>
              </div>
            </CardContent>
          </Card>
        </RadioGroup>

        <Button onClick={handleSubmit} disabled={saving} size="lg" className="w-full">
          {saving ? "Saving..." : "Continue with Selected Contract Type"}
        </Button>
      </div>
    </div>
  );
}
