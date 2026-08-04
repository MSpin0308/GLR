import { Database } from "@/integrations/supabase/types";

type Case = Database["public"]["Tables"]["cases"]["Row"];

interface ScoringFactors {
  state: number;
  amount: number;
  age: number;
  previouslyAssigned: number;
  bankruptcy: number;
  hasPayments: number;
  movedOutOfCountry: number;
  originalJudgment: number;
  isDefault: number;
  judgmentAgainstBusiness: number;
  debtorAge: number;
}

const STATE_SCORES: Record<string, number> = {
  MI: 10,
  OH: 8,
  IN: 8,
  IL: 7,
  WI: 7,
  PA: 6,
  NY: 5,
  CA: 4,
  FL: 4,
};

export function calculateCaseScore(caseData: Case): number {
  let score = 50; // Base score

  // State scoring (0-10 points)
  const stateScore = STATE_SCORES[caseData.judgment_state] || 5;
  score += stateScore;

  // Amount scoring (0-15 points)
  const amount = Number(caseData.original_judgment_amount);
  if (amount >= 50000) score += 15;
  else if (amount >= 25000) score += 12;
  else if (amount >= 10000) score += 8;
  else if (amount >= 5000) score += 5;
  else score += 2;

  // Age of judgment (0-10 points)
  const judgmentDate = new Date(caseData.judgment_date);
  const yearsOld = (Date.now() - judgmentDate.getTime()) / (1000 * 60 * 60 * 24 * 365);
  if (yearsOld < 2) score += 10;
  else if (yearsOld < 5) score += 7;
  else if (yearsOld < 8) score += 4;
  else if (yearsOld < 10) score += 2;
  else score -= 5; // Very old judgments lose points

  // Red flags (negative points)
  if (caseData.previously_assigned) score -= 15;
  if (caseData.has_bankruptcy_filing) score -= 12;
  if (caseData.debtor_moved_out_of_country) score -= 8;
  if (!caseData.has_original_judgment_copy) score -= 5;
  if (caseData.is_default_judgment) score -= 3;

  // Positive indicators
  if (caseData.has_received_payments) score += 8;
  if (caseData.judgment_against_business) score += 3;
  if (caseData.attorney_represented) score += 5;

  // Debtor age concerns
  if (caseData.debtor_age_or_status === "over_70") score -= 8;
  if (caseData.debtor_age_or_status === "deceased") score -= 15;

  // Ensure score stays in 0-100 range
  return Math.max(0, Math.min(100, score));
}

export function calculateBatchScore(cases: Case[]): {
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  riskLevel: "low" | "medium" | "high";
  totalValue: number;
  caseScores: { caseId: string; score: number }[];
} {
  if (cases.length === 0) {
    return {
      averageScore: 0,
      highestScore: 0,
      lowestScore: 0,
      riskLevel: "high",
      totalValue: 0,
      caseScores: [],
    };
  }

  const caseScores = cases.map((c) => ({
    caseId: c.id,
    score: calculateCaseScore(c),
  }));

  const scores = caseScores.map((cs) => cs.score);
  const averageScore = scores.reduce((a, b) => a + b, 0) / scores.length;
  const highestScore = Math.max(...scores);
  const lowestScore = Math.min(...scores);
  const totalValue = cases.reduce(
    (sum, c) => sum + Number(c.original_judgment_amount),
    0
  );

  let riskLevel: "low" | "medium" | "high";
  if (averageScore >= 70) riskLevel = "low";
  else if (averageScore >= 50) riskLevel = "medium";
  else riskLevel = "high";

  return {
    averageScore: Math.round(averageScore),
    highestScore,
    lowestScore,
    riskLevel,
    totalValue,
    caseScores,
  };
}

export function getScoringFactors(caseData: Case): ScoringFactors {
  const amount = Number(caseData.original_judgment_amount);
  const judgmentDate = new Date(caseData.judgment_date);
  const yearsOld = (Date.now() - judgmentDate.getTime()) / (1000 * 60 * 60 * 24 * 365);

  return {
    state: STATE_SCORES[caseData.judgment_state] || 5,
    amount:
      amount >= 50000 ? 15 : amount >= 25000 ? 12 : amount >= 10000 ? 8 : amount >= 5000 ? 5 : 2,
    age: yearsOld < 2 ? 10 : yearsOld < 5 ? 7 : yearsOld < 8 ? 4 : yearsOld < 10 ? 2 : -5,
    previouslyAssigned: caseData.previously_assigned ? -15 : 0,
    bankruptcy: caseData.has_bankruptcy_filing ? -12 : 0,
    hasPayments: caseData.has_received_payments ? 8 : 0,
    movedOutOfCountry: caseData.debtor_moved_out_of_country ? -8 : 0,
    originalJudgment: caseData.has_original_judgment_copy ? 0 : -5,
    isDefault: caseData.is_default_judgment ? -3 : 0,
    judgmentAgainstBusiness: caseData.judgment_against_business ? 3 : 0,
    debtorAge:
      caseData.debtor_age_or_status === "over_70"
        ? -8
        : caseData.debtor_age_or_status === "deceased"
          ? -15
          : 0,
  };
}
