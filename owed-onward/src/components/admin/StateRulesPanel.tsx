import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { 
  Scale, 
  Clock, 
  DollarSign, 
  Percent, 
  AlertTriangle, 
  Calendar, 
  Building2,
  Landmark,
  FileText
} from "lucide-react";
import { getStateConfig, type StateConfig } from "@/lib/stateConfig";

interface StateRulesPanelProps {
  stateCode: string;
  judgmentAmount: number;
  judgmentDate: string;
  interestRate?: number;
  calculatedInterest?: number;
  judgmentExpiresAt?: string;
}

export function StateRulesPanel({ 
  stateCode, 
  judgmentAmount,
  judgmentDate,
  interestRate,
  calculatedInterest,
  judgmentExpiresAt
}: StateRulesPanelProps) {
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

  // Use actual calculated interest or estimate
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

      {/* Interest & Totals Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Percent className="h-5 w-5" />
            Interest Calculation ({stateConfig.name})
          </CardTitle>
          <CardDescription>{stateConfig.interestNotes}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Interest Rate</p>
              <p className="text-xl font-bold text-primary">{displayInterestRate?.toFixed(2)}%</p>
              <p className="text-xs text-muted-foreground">per annum</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Days Since Judgment</p>
              <p className="text-xl font-bold">{daysSinceJudgment.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">{judgmentDateObj.toLocaleDateString()}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Interest Accrued</p>
              <p className="text-xl font-bold text-green-600">
                ${estimatedInterest.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total with Interest</p>
              <p className="text-xl font-bold">
                ${(judgmentAmount + estimatedInterest).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* State Rules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Garnishment Rules */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="h-4 w-4" />
              Wage Garnishment Rules
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-sm text-muted-foreground">Garnishment Cap</p>
              <p className="font-medium">{stateConfig.garnishmentCap}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Exemption Rules</p>
              <p className="font-medium text-sm">{stateConfig.wageExemptionRules}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Employer Response Deadline</p>
              <Badge variant="outline">{stateConfig.employerResponseDeadline}</Badge>
            </div>
            {stateConfig.garnishmentRenewalPeriod && (
              <div>
                <p className="text-sm text-muted-foreground">Garnishment Renewal</p>
                <Badge variant="secondary">{stateConfig.garnishmentRenewalPeriod}</Badge>
                <p className="text-xs text-muted-foreground mt-1">
                  Must refile with updated balance after this period
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Judgment & Lien Info */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Scale className="h-4 w-4" />
              Judgment & Liens
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-sm text-muted-foreground">Judgment Life</p>
              <p className="font-medium">{stateConfig.renewalPeriodYears} years</p>
              {expirationDate && (
                <p className="text-xs text-muted-foreground">
                  Expires: {expirationDate.toLocaleDateString()}
                </p>
              )}
            </div>
            {stateConfig.bankLevyRestrictions && (
              <div>
                <p className="text-sm text-muted-foreground">Bank Levy Restrictions</p>
                <p className="font-medium text-sm text-orange-600">{stateConfig.bankLevyRestrictions}</p>
              </div>
            )}
            {stateConfig.lienRequirements && (
              <div>
                <p className="text-sm text-muted-foreground">Lien Requirements</p>
                <p className="font-medium text-sm">{stateConfig.lienRequirements}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Statutes Reference */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="h-4 w-4" />
            Applicable Statutes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-2">Garnishment</p>
              <div className="space-y-1">
                {stateConfig.statutes.garnishment.map((statute, i) => (
                  <Badge key={i} variant="outline" className="mr-1 mb-1">{statute}</Badge>
                ))}
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-2">Execution</p>
              <div className="space-y-1">
                {stateConfig.statutes.execution.map((statute, i) => (
                  <Badge key={i} variant="outline" className="mr-1 mb-1">{statute}</Badge>
                ))}
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-2">Liens</p>
              <div className="space-y-1">
                {stateConfig.statutes.liens.map((statute, i) => (
                  <Badge key={i} variant="outline" className="mr-1 mb-1">{statute}</Badge>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filing Fees Quick Reference */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <DollarSign className="h-4 w-4" />
            Filing Fees ({stateConfig.name})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="p-3 bg-muted/50 rounded-lg">
              <p className="text-sm text-muted-foreground">Writ of Garnishment</p>
              <p className="text-lg font-bold">${stateConfig.filingFeesDetailed.writOfGarnishment}</p>
            </div>
            <div className="p-3 bg-muted/50 rounded-lg">
              <p className="text-sm text-muted-foreground">Bank Levy</p>
              <p className="text-lg font-bold">${stateConfig.filingFeesDetailed.bankLevy}</p>
            </div>
            <div className="p-3 bg-muted/50 rounded-lg">
              <p className="text-sm text-muted-foreground">Abstract of Judgment</p>
              <p className="text-lg font-bold">${stateConfig.filingFeesDetailed.abstract}</p>
            </div>
          </div>
          <Separator className="my-3" />
          <div className="space-y-1">
            {stateConfig.filingFees.map((fee, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span className="text-muted-foreground">{fee.name}</span>
                <span className="font-medium">{fee.amount}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}