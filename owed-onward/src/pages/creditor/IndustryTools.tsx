import { IndustryFeatures } from "@/components/creditor/IndustryFeatures";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { usePartnerStatus } from "@/hooks/usePartnerStatus";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

export default function IndustryTools() {
  const { isPartner, industryType, loading } = usePartnerStatus();
  const navigate = useNavigate();

  if (loading) {
    return (
      <DashboardLayout userRole="creditor">
        <div className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight">Industry Tools</h1>
        </div>
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </DashboardLayout>
    );
  }

  if (!isPartner || !industryType) {
    return (
      <DashboardLayout userRole="creditor">
        <div className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight">Industry Tools</h1>
        </div>
        <Alert>
          <Lock className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>This feature is available to partner organizations only.</span>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => navigate("/become-a-partner")}
            >
              Become a Partner
            </Button>
          </AlertDescription>
        </Alert>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="creditor">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Industry Tools</h1>
        <p className="text-muted-foreground">Access industry-specific features and integrations</p>
      </div>
      <IndustryFeatures />
    </DashboardLayout>
  );
}
