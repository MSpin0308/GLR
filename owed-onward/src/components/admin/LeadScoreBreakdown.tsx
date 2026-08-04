import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DollarSign, MapPin, FileText, Briefcase, Shield, User, CheckCircle, XCircle } from "lucide-react";

interface LeadScoreBreakdownProps {
  judgmentAmount: number | null;
  state: string | null;
  clientType: string | null;
  judgmentDate: string | null;
  ftMedium: string | null;
  totalScore: number | null;
  knowsDebtorAddress?: string | null;
  knowsDebtorEmployer?: string | null;
  debtorBankruptcyStatus?: string | null;
  previousCollectionAttempts?: boolean | null;
  courtCaseNumber?: string | null;
}

export function LeadScoreBreakdown({
  judgmentAmount, state, clientType, judgmentDate, ftMedium, totalScore,
  knowsDebtorAddress, knowsDebtorEmployer, debtorBankruptcyStatus,
  previousCollectionAttempts, courtCaseNumber,
}: LeadScoreBreakdownProps) {

  // Unified scoring - matches AI auto-score logic
  const validStates = ["MI", "IN", "IL", "WI", "MN"];
  const stateUpper = (state || "").toUpperCase().replace("MICHIGAN", "MI").replace("INDIANA", "IN")
    .replace("ILLINOIS", "IL").replace("WISCONSIN", "WI").replace("MINNESOTA", "MN");

  const scores = {
    validState: validStates.includes(stateUpper) ? 15 : 0,
    amountAbove1k: (judgmentAmount || 0) >= 1000 ? 10 : 0,
    amountAbove5k: (judgmentAmount || 0) >= 5000 ? 10 : 0,
    amountAbove10k: (judgmentAmount || 0) >= 10000 ? 5 : 0,
    caseNumber: courtCaseNumber?.trim() ? 15 : 0,
    knowsAddress: knowsDebtorAddress === "yes" ? 10 : 0,
    knowsEmployer: knowsDebtorEmployer === "yes" ? 15 : 0,
    noBankruptcy: debtorBankruptcyStatus === "no" ? 10 : 0,
    contactInfo: 5, // Has phone/email to be here
  };

  const calculatedTotal = Math.min(Object.values(scores).reduce((a, b) => a + b, 0), 100);

  const categories = [
    { name: "Valid State", icon: MapPin, score: scores.validState, maxScore: 15,
      description: stateUpper || "Not provided",
      pass: scores.validState > 0 },
    { name: "Judgment Amount", icon: DollarSign, score: scores.amountAbove1k + scores.amountAbove5k + scores.amountAbove10k, maxScore: 25,
      description: judgmentAmount ? `$${judgmentAmount.toLocaleString()}` : "Not provided",
      pass: (judgmentAmount || 0) >= 1000 },
    { name: "Court Case Number", icon: FileText, score: scores.caseNumber, maxScore: 15,
      description: courtCaseNumber || "Not provided",
      pass: scores.caseNumber > 0 },
    { name: "Debtor Address Known", icon: User, score: scores.knowsAddress, maxScore: 10,
      description: knowsDebtorAddress === "yes" ? "Yes" : knowsDebtorAddress || "Unknown",
      pass: knowsDebtorAddress === "yes" },
    { name: "Employer Known", icon: Briefcase, score: scores.knowsEmployer, maxScore: 15,
      description: knowsDebtorEmployer === "yes" ? "Yes" : knowsDebtorEmployer || "Unknown",
      pass: knowsDebtorEmployer === "yes" },
    { name: "No Bankruptcy", icon: Shield, score: scores.noBankruptcy, maxScore: 10,
      description: debtorBankruptcyStatus === "no" ? "Confirmed no bankruptcy" : debtorBankruptcyStatus === "yes" ? "BANKRUPTCY FLAGGED" : "Unknown",
      pass: debtorBankruptcyStatus === "no" },
  ];

  const getScoreColor = (score: number) => {
    if (score >= 75) return "text-green-600";
    if (score >= 50) return "text-amber-600";
    return "text-red-600";
  };

  const getRecommendation = (score: number) => {
    if (!validStates.includes(stateUpper)) return { text: "Outside service area", color: "bg-red-100 text-red-800" };
    if (debtorBankruptcyStatus === "yes") return { text: "Bankruptcy — needs review", color: "bg-red-100 text-red-800" };
    if (score >= 75) return { text: "Strong candidate — auto-qualify", color: "bg-green-100 text-green-800" };
    if (score >= 50) return { text: "Needs manual review", color: "bg-amber-100 text-amber-800" };
    return { text: "Below threshold — likely reject", color: "bg-red-100 text-red-800" };
  };

  const rec = getRecommendation(calculatedTotal);

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">Lead Score Breakdown</CardTitle>
          <div className="flex items-center gap-2">
            <span className={`text-2xl font-bold ${getScoreColor(calculatedTotal)}`}>{calculatedTotal}</span>
            <span className="text-sm text-muted-foreground">/ 100</span>
          </div>
        </div>
        <Badge className={`text-xs ${rec.color}`}>{rec.text}</Badge>
      </CardHeader>
      <CardContent className="space-y-3">
        {categories.map((cat) => {
          const Icon = cat.icon;
          return (
            <div key={cat.name} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  {cat.pass ? <CheckCircle className="h-3.5 w-3.5 text-green-500" /> : <XCircle className="h-3.5 w-3.5 text-red-400" />}
                  <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>{cat.name}</span>
                </div>
                <span className={`font-medium ${cat.score > 0 ? "text-green-600" : "text-red-400"}`}>
                  {cat.score}/{cat.maxScore}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Progress value={(cat.score / cat.maxScore) * 100} className="h-1.5" />
                <span className="text-xs text-muted-foreground w-24 text-right truncate">{cat.description}</span>
              </div>
            </div>
          );
        })}

        <div className="pt-2 border-t">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Auto-qualify: ≥75</span>
            <span>Review: 50-74</span>
            <span>Reject: &lt;50</span>
          </div>
          <Progress value={calculatedTotal} className="h-2 mt-1" />
        </div>
      </CardContent>
    </Card>
  );
}

// Bulk score breakdown (keep existing for partner applications)
export function BulkScoreBreakdown({ score, totalCases, states, amount }: {
  score: number | null; totalCases: number | null; states: string | null; amount: string | null;
}) {
  return (
    <Card>
      <CardContent className="pt-4 space-y-2 text-sm">
        <div className="flex justify-between"><span>Total Cases:</span><span className="font-medium">{totalCases || "?"}</span></div>
        <div className="flex justify-between"><span>States:</span><span className="font-medium">{states || "?"}</span></div>
        <div className="flex justify-between"><span>Total Value:</span><span className="font-medium">{amount || "?"}</span></div>
        <div className="flex justify-between"><span>Trust Score:</span><span className="font-medium">{score || "?"}/100</span></div>
      </CardContent>
    </Card>
  );
}
