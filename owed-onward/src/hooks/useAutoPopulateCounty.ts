import { useEffect, useState } from "react";

const BRIDGE_URL = import.meta.env.VITE_AGENT_BRIDGE_URL || window.location.origin;

interface AutoPopulateResult {
  countyInfo: any;
  loaded: boolean;
  error: string | null;
}

/**
 * Auto-populates county knowledge (court, sheriff, clerk info) when a case page loads.
 * Checks our county knowledge base first, then falls back to agent lookup.
 * Only runs once per case — caches results.
 */
export function useAutoPopulateCounty(
  state: string | undefined,
  county: string | undefined,
  caseId: string | undefined
): AutoPopulateResult {
  const [countyInfo, setCountyInfo] = useState<any>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!state || !county || !caseId) {
      setLoaded(true);
      return;
    }

    const cacheKey = `county_info_${state}_${county}`;
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
      try {
        setCountyInfo(JSON.parse(cached));
        setLoaded(true);
        return;
      } catch {}
    }

    const fetchInfo = async () => {
      try {
        const resp = await fetch(`${BRIDGE_URL}/api/glrs/enforcement/county-info/${state}/${county}`, {
          method: "GET",
        });
        if (resp.ok) {
          const data = await resp.json();
          setCountyInfo(data);
          sessionStorage.setItem(cacheKey, JSON.stringify(data));
        }
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoaded(true);
      }
    };

    fetchInfo();
  }, [state, county, caseId]);

  return { countyInfo, loaded, error };
}

/**
 * Gets the current interest amount for use in enforcement documents.
 * Calculates live interest from judgment date + state rate.
 */
export function calculateLiveInterest(
  judgmentAmount: number,
  judgmentDate: string,
  annualRate: number
): { interest: number; totalDue: number; daysElapsed: number } {
  const jDate = new Date(judgmentDate);
  const now = new Date();
  const msElapsed = now.getTime() - jDate.getTime();
  const daysElapsed = msElapsed / (1000 * 60 * 60 * 24);
  const interest = judgmentAmount * (annualRate / 100 / 365) * daysElapsed;
  return {
    interest: Math.round(interest * 100) / 100,
    totalDue: Math.round((judgmentAmount + interest) * 100) / 100,
    daysElapsed: Math.floor(daysElapsed),
  };
}

/**
 * Gets enforcement document amounts including current interest.
 * Used by DocForge when generating garnishment/levy documents.
 */
export function getEnforcementAmounts(caseData: any, interestCalc: any) {
  const judgmentAmount = caseData?.original_judgment_amount || 0;
  const judgmentDate = caseData?.judgment_date || "";
  const annualRate = interestCalc?.annual_rate || 5.0;

  const { interest, totalDue, daysElapsed } = calculateLiveInterest(
    judgmentAmount, judgmentDate, annualRate
  );

  // Include costs if available
  const costs = caseData?.total_costs || 0;

  return {
    original_judgment: judgmentAmount,
    accrued_interest: interest,
    interest_rate: annualRate,
    days_since_judgment: daysElapsed,
    recoverable_costs: costs,
    total_amount_due: totalDue + costs,
    as_of_date: new Date().toISOString().split("T")[0],
    formatted: {
      judgment: `$${judgmentAmount.toLocaleString()}`,
      interest: `$${interest.toLocaleString()}`,
      costs: `$${costs.toLocaleString()}`,
      total: `$${(totalDue + costs).toLocaleString()}`,
    }
  };
}
