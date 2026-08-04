import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Target, CheckCircle2 } from "lucide-react";

export function PartnershipBenefits() {
  const benefits = [
    "Dedicated account manager",
    "Priority case review",
    "Custom reporting dashboards",
    "API access for integrations",
    "Bulk upload capabilities",
    "Early access to new features"
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5" />
          Partnership Benefits
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {benefits.map((benefit, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0" />
              <span className="text-sm">{benefit}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-4">
          Available to all active partners based on tier status
        </p>
      </CardContent>
    </Card>
  );
}
