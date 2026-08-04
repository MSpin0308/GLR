import { ReactNode } from "react";
import { usePartnerStatus } from "@/hooks/usePartnerStatus";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface PartnerGateProps {
  children: ReactNode;
  fallback?: ReactNode;
  showUpgradePrompt?: boolean;
}

export function PartnerGate({ children, fallback, showUpgradePrompt = false }: PartnerGateProps) {
  const { isPartner, loading } = usePartnerStatus();
  const navigate = useNavigate();

  if (loading) return null;

  if (!isPartner) {
    if (showUpgradePrompt) {
      return (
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
      );
    }
    return fallback || null;
  }

  return <>{children}</>;
}
