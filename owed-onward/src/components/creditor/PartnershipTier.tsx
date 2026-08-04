import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Award } from "lucide-react";

interface PartnershipTierProps {
  tierInfo: {
    currentTier: string;
    currentRate: number;
    acceptedCases: number;
    nextTier: { name: string; casesNeeded: number; rate: number } | null;
  };
}

export function PartnershipTier({ tierInfo }: PartnershipTierProps) {
  const tierProgress = tierInfo.nextTier && tierInfo.nextTier.casesNeeded > 0
    ? (tierInfo.acceptedCases / (tierInfo.acceptedCases + tierInfo.nextTier.casesNeeded)) * 100 
    : 100;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Award className="h-5 w-5" />
          Partnership Tier Status
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Current Tier</p>
            <p className="text-2xl font-bold">{tierInfo.currentTier}</p>
          </div>
          <Badge variant="default" className="text-lg px-4 py-2">
            {tierInfo.currentRate}%
          </Badge>
        </div>

        {tierInfo.nextTier && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Progress to {tierInfo.nextTier.name}</span>
              <span className="font-medium">
                {tierInfo.acceptedCases} / {tierInfo.acceptedCases + tierInfo.nextTier.casesNeeded} cases
              </span>
            </div>
            <Progress value={tierProgress} className="h-2" />
            <p className="text-xs text-muted-foreground">
              {tierInfo.nextTier.casesNeeded} more cases to unlock {tierInfo.nextTier.rate}% rate
            </p>
          </div>
        )}

        {!tierInfo.nextTier && (
          <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 dark:bg-green-950 p-3 rounded-lg">
            <Award className="h-4 w-4" />
            <span>You've reached the highest tier!</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
