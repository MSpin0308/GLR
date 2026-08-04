import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Palette, CheckCircle2, XCircle } from "lucide-react";

interface WhiteLabelBrandingProps {
  hasWhiteLabel: boolean;
}

export function WhiteLabelBranding({ hasWhiteLabel }: WhiteLabelBrandingProps) {
  const navigate = useNavigate();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Palette className="h-5 w-5" />
          White Label Branding
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              {hasWhiteLabel ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <span className="font-medium text-green-600">Active</span>
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5 text-muted-foreground" />
                  <span className="font-medium text-muted-foreground">Not Set Up</span>
                </>
              )}
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              {hasWhiteLabel 
                ? "Your organization logo is set up and visible to clients" 
                : "Upload your logo to personalize client communications"}
            </p>
          </div>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => navigate("/creditor/organization")}
        >
          {hasWhiteLabel ? "Update Branding" : "Set Up Branding"}
        </Button>
      </CardContent>
    </Card>
  );
}
