import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Scale, CheckCircle2, Shield } from "lucide-react";

interface CourtRecordMatcherProps {
  caseData: {
    court_case_number?: string | null;
    court_name?: string | null;
    judgment_date?: string | null;
    judgment_state?: string | null;
    original_judgment_amount?: number | null;
  };
  civilRecords: Array<{
    id: string;
    data: {
      case_number?: string;
      court_name?: string;
      filing_date?: string;
      court_state?: string;
      amount?: number;
      is_judgment_match?: boolean;
    };
  }>;
  onMatchFound?: (scoreBoost: number, matchDetails: MatchDetails) => void;
}

interface MatchDetails {
  caseNumberMatch: boolean;
  courtNameMatch: boolean;
  dateMatch: boolean;
  stateMatch: boolean;
  amountMatch: boolean;
  totalBoost: number;
  confidence: "high" | "medium" | "low";
}

export function CourtRecordMatcher({ caseData, civilRecords, onMatchFound }: CourtRecordMatcherProps) {
  const matchResults = useMemo(() => {
    if (!civilRecords || civilRecords.length === 0) return [];
    
    return civilRecords.map(record => {
      const data = record.data || {};
      let scoreBoost = 0;
      const matches: string[] = [];
      const details: MatchDetails = {
        caseNumberMatch: false,
        courtNameMatch: false,
        dateMatch: false,
        stateMatch: false,
        amountMatch: false,
        totalBoost: 0,
        confidence: "low"
      };
      
      // Case number match (+25 points)
      if (caseData.court_case_number && data.case_number) {
        const normalizedClient = normalizeCaseNumber(caseData.court_case_number);
        const normalizedRecord = normalizeCaseNumber(data.case_number);
        if (normalizedClient === normalizedRecord) {
          scoreBoost += 25;
          matches.push("Case number match");
          details.caseNumberMatch = true;
        }
      }
      
      // Court name match (+10 points)
      if (caseData.court_name && data.court_name) {
        const clientCourt = (caseData.court_name || "").toLowerCase().trim();
        const recordCourt = data.court_name.toLowerCase().trim();
        if (clientCourt.includes(recordCourt) || recordCourt.includes(clientCourt)) {
          scoreBoost += 10;
          matches.push("Court name match");
          details.courtNameMatch = true;
        }
      }
      
      // State match (+5 points)
      if (caseData.judgment_state && data.court_state) {
        const clientState = (caseData.judgment_state || "").toUpperCase().trim();
        const recordState = data.court_state.toUpperCase().trim();
        if (clientState === recordState) {
          scoreBoost += 5;
          matches.push("State match");
          details.stateMatch = true;
        }
      }
      
      // Date match (+5 points - within 30 days)
      if (caseData.judgment_date && data.filing_date) {
        const clientDate = new Date(caseData.judgment_date);
        const recordDate = new Date(data.filing_date);
        const daysDiff = Math.abs((clientDate.getTime() - recordDate.getTime()) / (1000 * 60 * 60 * 24));
        if (daysDiff <= 30) {
          scoreBoost += 5;
          matches.push("Date match (within 30 days)");
          details.dateMatch = true;
        }
      }
      
      // Amount match (+5 points - within 10%)
      if (caseData.original_judgment_amount && data.amount) {
        const clientAmount = caseData.original_judgment_amount;
        const recordAmount = data.amount;
        const percentDiff = Math.abs(clientAmount - recordAmount) / clientAmount;
        if (percentDiff <= 0.10) {
          scoreBoost += 5;
          matches.push("Amount match (within 10%)");
          details.amountMatch = true;
        }
      }
      
      details.totalBoost = scoreBoost;
      
      // Determine confidence level
      if (details.caseNumberMatch) {
        details.confidence = "high";
      } else if ((details.courtNameMatch && details.stateMatch) || 
                 (details.dateMatch && details.stateMatch)) {
        details.confidence = "medium";
      }
      
      return {
        recordId: record.id,
        scoreBoost,
        matches,
        details,
        isStrongMatch: scoreBoost >= 25,
        isTotalMatch: scoreBoost >= 40
      };
    }).filter(result => result.scoreBoost > 0);
  }, [caseData, civilRecords]);

  const strongestMatch = matchResults.find(r => r.isTotalMatch) || matchResults.find(r => r.isStrongMatch);
  
  // Notify parent of match if found
  useMemo(() => {
    if (strongestMatch && onMatchFound) {
      onMatchFound(strongestMatch.scoreBoost, strongestMatch.details);
    }
  }, [strongestMatch, onMatchFound]);

  if (matchResults.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      {strongestMatch?.isTotalMatch && (
        <Alert className="border-green-500/50 bg-green-500/10">
          <Shield className="h-4 w-4 text-green-600" />
          <AlertDescription className="ml-2">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-green-700 dark:text-green-400">
                IDENTITY CONFIRMED VIA COURT RECORDS
              </span>
              <Badge className="bg-green-600 text-white text-xs">+{strongestMatch.scoreBoost} pts</Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Multiple court record fields match the client's judgment
            </p>
          </AlertDescription>
        </Alert>
      )}
      
      {matchResults.map((result) => (
        <div 
          key={result.recordId}
          className={`p-3 rounded-lg border ${
            result.isTotalMatch 
              ? 'border-green-500 bg-green-500/5' 
              : result.isStrongMatch 
                ? 'border-amber-500/50 bg-amber-500/5'
                : 'border-muted'
          }`}
        >
          <div className="flex items-center gap-2 mb-2">
            <Scale className={`h-4 w-4 ${result.isStrongMatch ? 'text-green-600' : 'text-amber-600'}`} />
            <span className="text-sm font-medium">
              Court Record Match
            </span>
            <Badge 
              variant={result.isTotalMatch ? "default" : "secondary"}
              className={result.isTotalMatch ? "bg-green-600" : ""}
            >
              +{result.scoreBoost} score boost
            </Badge>
          </div>
          
          <div className="flex flex-wrap gap-1.5">
            {result.matches.map((match, idx) => (
              <Badge 
                key={idx} 
                variant="outline" 
                className="text-xs flex items-center gap-1 bg-background"
              >
                <CheckCircle2 className="h-3 w-3 text-green-600" />
                {match}
              </Badge>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// Helper to normalize case numbers for comparison
function normalizeCaseNumber(caseNumber: string): string {
  return caseNumber
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '') // Remove all non-alphanumeric
    .trim();
}
