import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { 
  Scale, 
  Percent, 
  AlertTriangle, 
  Building2,
  FileText,
  Landmark,
  Calendar
} from "lucide-react";
import { getStateConfig } from "@/lib/stateConfig";

interface CompactStateRulesPanelProps {
  stateCode: string;
  judgmentAmount: number;
  judgmentDate: string;
  interestRate?: number;
  calculatedInterest?: number;
  judgmentExpiresAt?: string;
}

export function CompactStateRulesPanel({ 
  stateCode, 
  judgmentAmount,
  judgmentDate,
  interestRate,
  calculatedInterest,
  judgmentExpiresAt
}: CompactStateRulesPanelProps) {
  const stateConfig = getStateConfig(stateCode);
  
  if (!stateConfig) {
    return (
      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Unknown State</AlertTitle>
        <AlertDescription>
          State "{stateCode}" is not in our supported states (MI, IN, IL, WI, MN).
        </AlertDescription>
      </Alert>
    );
  }

  const judgmentDateObj = new Date(judgmentDate);
  const expirationDate = judgmentExpiresAt ? new Date(judgmentExpiresAt) : null;
  const daysUntilExpiration = expirationDate 
    ? Math.ceil((expirationDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;
  const renewalWarning = daysUntilExpiration !== null && daysUntilExpiration < 365;
  const daysSinceJudgment = Math.ceil((Date.now() - judgmentDateObj.getTime()) / (1000 * 60 * 60 * 24));

  const displayInterestRate = interestRate ?? (
    typeof stateConfig.interestRateNumeric === 'number' 
      ? stateConfig.interestRateNumeric * 100 
      : (judgmentAmount <= 50000 
          ? (stateConfig.interestRateNumeric as any)?.under50k * 100 
          : (stateConfig.interestRateNumeric as any)?.over50k * 100)
  );

  const estimatedInterest = calculatedInterest ?? (
    judgmentAmount * (displayInterestRate / 100 / 365) * daysSinceJudgment
  );

  return (
    <div className="space-y-4">
      {/* Renewal Warning Alert */}
      {renewalWarning && (
        <Alert variant="destructive" className="border-orange-500 bg-orange-50">
          <AlertTriangle className="h-4 w-4 text-orange-600" />
          <AlertTitle className="text-orange-800">Judgment Renewal Required</AlertTitle>
          <AlertDescription className="text-orange-700">
            This judgment expires in {daysUntilExpiration} days ({expirationDate?.toLocaleDateString()}).
            File for renewal to maintain enforceability.
          </AlertDescription>
        </Alert>
      )}

      {/* Combined State Rules & Interest Card */}
      <Card className="border-primary/20">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Scale className="h-5 w-5 text-primary" />
            {stateConfig.name} State Rules & Interest
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Interest Calculation Row */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 p-3 bg-primary/5 rounded-lg">
            <div className="flex items-center gap-2">
              <Percent className="h-4 w-4 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Rate</p>
                <p className="text-lg font-bold text-primary">{displayInterestRate?.toFixed(2)}%</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Days</p>
                <p className="text-lg font-bold">{daysSinceJudgment.toLocaleString()}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Interest Accrued</p>
              <p className="text-lg font-bold text-green-600">
                ${estimatedInterest.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Due</p>
              <p className="text-lg font-bold">
                ${(judgmentAmount + estimatedInterest).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            {expirationDate && (
              <div>
                <p className="text-xs text-muted-foreground">Expires</p>
                <p className={`text-lg font-bold ${renewalWarning ? 'text-orange-600' : ''}`}>
                  {expirationDate.toLocaleDateString()}
                </p>
              </div>
            )}
          </div>

          {/* Three-column grid for rules */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Garnishment Rules */}
            <div className="p-3 bg-muted/30 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Building2 className="h-4 w-4 text-primary" />
                <span className="font-semibold text-sm">Wage Garnishment</span>
              </div>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-muted-foreground">Cap: </span>
                  <span>{stateConfig.garnishmentCap}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Response: </span>
                  <Badge variant="outline" className="text-xs">{stateConfig.employerResponseDeadline}</Badge>
                </div>
                {stateConfig.garnishmentRenewalPeriod && (
                  <div>
                    <span className="text-muted-foreground">Renewal: </span>
                    <Badge variant="secondary" className="text-xs">{stateConfig.garnishmentRenewalPeriod}</Badge>
                  </div>
                )}
              </div>
            </div>

            {/* Judgment & Liens */}
            <div className="p-3 bg-muted/30 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Landmark className="h-4 w-4 text-primary" />
                <span className="font-semibold text-sm">Judgment & Liens</span>
              </div>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-muted-foreground">Judgment Life: </span>
                  <span>{stateConfig.renewalPeriodYears} years</span>
                </div>
                {stateConfig.bankLevyRestrictions && (
                  <div className="text-orange-600 text-xs mt-1">
                    ⚠️ {stateConfig.bankLevyRestrictions}
                  </div>
                )}
              </div>
            </div>

            {/* Statutes */}
            <div className="p-3 bg-muted/30 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="h-4 w-4 text-primary" />
                <span className="font-semibold text-sm">Statutes</span>
              </div>
              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-muted-foreground block">Garnishment:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {stateConfig.statutes.garnishment.map((s, i) => (
                      <Badge key={i} variant="outline" className="text-xs">{s}</Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-muted-foreground block">Execution:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {stateConfig.statutes.execution.map((s, i) => (
                      <Badge key={i} variant="outline" className="text-xs">{s}</Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-muted-foreground block">Liens:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {stateConfig.statutes.liens.map((s, i) => (
                      <Badge key={i} variant="outline" className="text-xs">{s}</Badge>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}