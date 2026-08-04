// 5-State Configuration for Judgment Collection Platform
// Michigan, Indiana, Illinois, Wisconsin, Minnesota

export interface StateConfig {
  code: string;
  name: string;
  interestRate: string;
  interestRateNumeric?: number | { under50k: number; over50k: number };
  interestNotes: string;
  filingFees: {
    name: string;
    amount: string;
    notes?: string;
  }[];
  filingFeesDetailed: {
    writOfGarnishment: number;
    bankLevy: number;
    abstract: number;
  };
  garnishmentCap: string;
  caseNumberFormat: string;
  renewalPeriodYears: number;
  wageGarnishmentRenewalDays?: number;
  statutes: {
    garnishment: string[];
    execution: string[];
    liens: string[];
  };
  wageExemptionRules: string;
  employerResponseDeadline: string;
  garnishmentRenewalPeriod?: string;
  bankLevyRestrictions?: string;
  lienRequirements?: string;
}

export const SUPPORTED_STATES: StateConfig[] = [
  {
    code: 'MI',
    name: 'Michigan',
    interestRate: '4.016% (Jan 2025) / 4.083% (Jul 2025)',
    interestRateNumeric: 0.05,
    interestNotes: 'Variable rate per MCL 600.6013, published semiannually, capped at 13%',
    filingFees: [
      { name: 'Writ of Garnishment', amount: '$15', notes: 'Circuit court fee' },
      { name: 'E-Filing Fee', amount: '$25', notes: 'MiFILE system' },
      { name: 'Disclosure Fee (Wage)', amount: '$35', notes: 'Periodic wage garnishment' },
    ],
    filingFeesDetailed: {
      writOfGarnishment: 15,
      bankLevy: 15,
      abstract: 25,
    },
    garnishmentCap: '25% of disposable earnings or 30× federal minimum wage',
    caseNumberFormat: 'MI-YYYY-XXXXXX',
    renewalPeriodYears: 10,
    wageGarnishmentRenewalDays: 182,
    statutes: {
      garnishment: ['MCL 600.4012', 'MCR 3.101'],
      execution: ['MCL 600.6104'],
      liens: ['MCL 600.2801'],
    },
    wageExemptionRules: '25% disposable or amount above 30× federal minimum wage',
    employerResponseDeadline: '14 days',
    garnishmentRenewalPeriod: '182 days',
  },
  {
    code: 'IN',
    name: 'Indiana',
    interestRate: '8.0%',
    interestRateNumeric: 0.08,
    interestNotes: 'IC 24-4.6-1-101 - Fixed 8% per year for judgments',
    filingFees: [
      { name: 'Civil Filing Fee (Post-Judgment)', amount: '$157', notes: 'Base fee for proceedings supplemental' },
      { name: 'Sheriff Service Fee', amount: '$28', notes: 'If sheriff service required' },
    ],
    filingFeesDetailed: {
      writOfGarnishment: 25,
      bankLevy: 25,
      abstract: 25,
    },
    garnishmentCap: '25% of disposable earnings or 30× federal minimum wage',
    caseNumberFormat: 'IN-YYYY-XXXXXX',
    renewalPeriodYears: 20,
    statutes: {
      garnishment: ['Ind. Code 24-4.5-5-105'],
      execution: ['Ind. Trial Rule 69'],
      liens: ['Ind. Code 34-55-9'],
    },
    wageExemptionRules: '25% disposable or above 30× federal minimum',
    employerResponseDeadline: 'Immediately upon service',
    lienRequirements: 'Standard recording requirements per Ind. Code 34-55-9',
  },
  {
    code: 'IL',
    name: 'Illinois',
    interestRate: '9.0%',
    interestRateNumeric: 0.09,
    interestNotes: '735 ILCS 5/2-1303 - 9% per year (6% against local government)',
    filingFees: [
      { name: 'Wage Deduction Filing Fee', amount: '$200-$300', notes: 'Varies by county (Cook ~$287+, Will ~$236)' },
      { name: 'County Law Library Fee', amount: '$5', notes: 'Additional county fees may apply' },
    ],
    filingFeesDetailed: {
      writOfGarnishment: 90,
      bankLevy: 90,
      abstract: 55,
    },
    garnishmentCap: '15% of gross or disposable over 45× greater of federal/state minimum wage',
    caseNumberFormat: 'IL-YYYY-XXXXXX',
    renewalPeriodYears: 7,
    statutes: {
      garnishment: ['735 ILCS 5/12-801–825'],
      execution: ['735 ILCS 5/12-111'],
      liens: ['735 ILCS 5/12-101'],
    },
    wageExemptionRules: '15% gross OR disposable minus (45× min wage)',
    employerResponseDeadline: '20 days',
    bankLevyRestrictions: 'Citation to discover assets required first',
  },
  {
    code: 'WI',
    name: 'Wisconsin',
    interestRate: 'Variable (1% + prime)',
    interestRateNumeric: 0.12,
    interestNotes: 'Wis. Stat. 814.04(4) - Floating rate updated semiannually',
    filingFees: [
      { name: 'Earnings Garnishment (≤$10k)', amount: '$92.50', notes: 'Dane County example' },
      { name: 'Earnings Garnishment (>$10k)', amount: '$210.50', notes: 'Dane County example' },
    ],
    filingFeesDetailed: {
      writOfGarnishment: 15,
      bankLevy: 15,
      abstract: 5,
    },
    garnishmentCap: '20% of disposable earnings (with poverty-line protections)',
    caseNumberFormat: 'WI-YYYY-XXXXXX',
    renewalPeriodYears: 20,
    statutes: {
      garnishment: ['Wis. Stat. 812.34–44'],
      execution: ['Wis. Stat. 815.05'],
      liens: ['Wis. Stat. 806.15'],
    },
    wageExemptionRules: '20% disposable + poverty protections; $217.50/week minimum',
    employerResponseDeadline: 'Immediately',
    garnishmentRenewalPeriod: '13 weeks',
    bankLevyRestrictions: 'Joint account limitations apply',
  },
  {
    code: 'MN',
    name: 'Minnesota',
    interestRate: '4.0% (≤$50k) / 10.0% (>$50k)',
    interestRateNumeric: { under50k: 0.04, over50k: 0.10 },
    interestNotes: 'Minn. Stat. § 549.09 - SCAO annual rate (2025: 4% for ≤$50k, 10% for >$50k)',
    filingFees: [
      { name: 'Writ Issuance Fee', amount: '$55', notes: 'Statewide base fee' },
      { name: 'Motion Filing Fee', amount: '$100', notes: 'Civil/family motion' },
    ],
    filingFeesDetailed: {
      writOfGarnishment: 15,
      bankLevy: 15,
      abstract: 46,
    },
    garnishmentCap: '25% of disposable earnings or 40× greater of federal/state minimum wage',
    caseNumberFormat: 'MN-YYYY-XXXXXX',
    renewalPeriodYears: 10,
    statutes: {
      garnishment: ['Minn. Stat. 571.71–571.926'],
      execution: ['Minn. Stat. 550.04'],
      liens: ['Minn. Stat. 548.09'],
    },
    wageExemptionRules: 'First $400/week + 75% of remainder; 25% disposable OR amount above 40× minimum wage',
    employerResponseDeadline: 'Immediately',
    bankLevyRestrictions: 'Exempt funds warning required',
    lienRequirements: '10-day pre-notice to debtor required',
  },
];

export const STATE_CODES = SUPPORTED_STATES.map(s => s.code);
export const STATE_MAP = SUPPORTED_STATES.reduce((acc, state) => {
  acc[state.code] = state;
  return acc;
}, {} as Record<string, StateConfig>);

export function getStateConfig(stateCode: string): StateConfig | undefined {
  return STATE_MAP[stateCode];
}

export function generateCaseNumber(stateCode: string, sequenceNumber?: number): string {
  const year = new Date().getFullYear();
  const seq = sequenceNumber || Math.floor(Math.random() * 999999);
  return `${stateCode}-${year}-${seq.toString().padStart(6, '0')}`;
}

// Helper function to get numeric interest rate
export function getNumericInterestRate(stateCode: string, judgmentAmount?: number): number {
  const config = getStateConfig(stateCode);
  if (!config) return 0;
  
  const rate = config.interestRateNumeric;
  if (typeof rate === 'number') return rate;
  if (typeof rate === 'object' && judgmentAmount !== undefined) {
    return judgmentAmount <= 50000 ? rate.under50k : rate.over50k;
  }
  return 0;
}
