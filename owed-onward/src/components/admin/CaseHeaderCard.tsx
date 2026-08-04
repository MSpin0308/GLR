import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { 
  CheckCircle2, AlertTriangle, Building2, MapPin, 
  CreditCard, User, Shield 
} from "lucide-react";
import { getStateConfig } from "@/lib/stateConfig";

interface CaseHeaderCardProps {
  caseData: any;
  interestCalc: any;
  organizationName: string;
  intelligenceStats?: {
    employerCount: number;
    hasVerifiedEmployer: boolean;
    addressCount: number;
    hasVerifiedAddress: boolean;
    bankCount: number;
    hasSSN: boolean;
  };
}

export function CaseHeaderCard({ 
  caseData, 
  interestCalc, 
  organizationName,
  intelligenceStats 
}: CaseHeaderCardProps) {
  // Live updating clock for interest calculations
  const [currentTime, setCurrentTime] = useState(Date.now());
  
  // Update every minute to keep interest calculations current
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 60000); // Update every minute
    
    return () => clearInterval(interval);
  }, []);

  // Get state config for interest rate
  const stateConfig = getStateConfig(caseData.judgment_state);
  
  // Calculate live interest
  const judgmentDateObj = new Date(caseData.judgment_date);
  const msFromJudgment = currentTime - judgmentDateObj.getTime();
  const exactDaysFraction = msFromJudgment / (1000 * 60 * 60 * 24);
  
  const displayInterestRate = interestCalc?.annual_rate ?? (
    stateConfig && typeof stateConfig.interestRateNumeric === 'number' 
      ? stateConfig.interestRateNumeric * 100 
      : 5.0
  );
  
  // Calculate interest based on exact time elapsed
  const liveInterest = interestCalc?.calculated_interest ?? (
    caseData.original_judgment_amount * (displayInterestRate / 100 / 365) * exactDaysFraction
  );
  
  const liveTotalDue = caseData.original_judgment_amount + liveInterest;

  return (
    <Card className="border-l-4 border-l-primary">
      <CardContent className="pt-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          {/* Left: Case & Party Info */}
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold">Case {caseData.case_number}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <div>
                <span className="font-medium text-foreground">Debtor:</span>{" "}
                {caseData.debtor_name}
              </div>
              <div>
                <span className="font-medium text-foreground">Client:</span>{" "}
                {organizationName}
              </div>
              <div>
                <span className="font-medium text-foreground">State:</span>{" "}
                {caseData.judgment_state}
              </div>
              {caseData.court_name && (
                <div>
                  <span className="font-medium text-foreground">Court:</span>{" "}
                  {caseData.court_name}
                </div>
              )}
            </div>
          </div>

          {/* Right: Financial Summary - Live Updating */}
          <div className="flex flex-wrap gap-6 lg:text-right">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Judgment</p>
              <p className="text-xl font-bold">
                ${(caseData.original_judgment_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1 justify-end">
                Interest
                <span className="inline-block w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" title="Live updating" />
              </p>
              <p className="text-xl font-bold text-amber-600">
                +${liveInterest.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1 justify-end">
                Total Due
                <span className="inline-block w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" title="Live updating" />
              </p>
              <p className="text-xl font-bold text-primary">
                ${liveTotalDue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </div>

        {/* Quick Status Pills */}
        {intelligenceStats && (
          <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t">
            {/* SSN Status */}
            {caseData.debtor_ssn_last4 ? (
              <Badge variant="outline" className="bg-green-500/10 text-green-700 border-green-500/30">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                SSN Verified
              </Badge>
            ) : (
              <Badge variant="outline" className="bg-amber-500/10 text-amber-700 border-amber-500/30">
                <AlertTriangle className="h-3 w-3 mr-1" />
                SSN Needed
              </Badge>
            )}

            {/* Employer Status */}
            {intelligenceStats.hasVerifiedEmployer ? (
              <Badge variant="outline" className="bg-green-500/10 text-green-700 border-green-500/30">
                <Building2 className="h-3 w-3 mr-1" />
                Employer Found ({intelligenceStats.employerCount})
              </Badge>
            ) : intelligenceStats.employerCount > 0 ? (
              <Badge variant="outline" className="bg-blue-500/10 text-blue-700 border-blue-500/30">
                <Building2 className="h-3 w-3 mr-1" />
                {intelligenceStats.employerCount} Employer Lead{intelligenceStats.employerCount > 1 ? 's' : ''}
              </Badge>
            ) : (
              <Badge variant="outline" className="bg-muted text-muted-foreground">
                <Building2 className="h-3 w-3 mr-1" />
                No Employer
              </Badge>
            )}

            {/* Address Status */}
            {intelligenceStats.hasVerifiedAddress ? (
              <Badge variant="outline" className="bg-green-500/10 text-green-700 border-green-500/30">
                <MapPin className="h-3 w-3 mr-1" />
                Address Verified
              </Badge>
            ) : intelligenceStats.addressCount > 0 ? (
              <Badge variant="outline" className="bg-blue-500/10 text-blue-700 border-blue-500/30">
                <MapPin className="h-3 w-3 mr-1" />
                {intelligenceStats.addressCount} Address Lead{intelligenceStats.addressCount > 1 ? 's' : ''}
              </Badge>
            ) : null}

            {/* Bank Candidates */}
            {intelligenceStats.bankCount > 0 && (
              <Badge variant="outline" className="bg-purple-500/10 text-purple-700 border-purple-500/30">
                <CreditCard className="h-3 w-3 mr-1" />
                {intelligenceStats.bankCount} Bank Candidate{intelligenceStats.bankCount > 1 ? 's' : ''}
              </Badge>
            )}

            {/* Aliases */}
            {caseData.debtor_aliases && caseData.debtor_aliases.length > 0 && (
              <Badge variant="outline" className="bg-muted">
                <User className="h-3 w-3 mr-1" />
                {caseData.debtor_aliases.length} Alias{caseData.debtor_aliases.length > 1 ? 'es' : ''}
              </Badge>
            )}

            {/* DL Status */}
            {caseData.debtor_dl_number && (
              <Badge variant="outline" className="bg-green-500/10 text-green-700 border-green-500/30">
                <Shield className="h-3 w-3 mr-1" />
                DL on File
              </Badge>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
