import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  enforcementCategories,
  EnforcementCategoryId,
  CategoryStatus,
  EnforcementCategory
} from "@/config/enforcementCategories";

interface CaseData {
  employer_name?: string | null;
  known_bank_name?: string | null;
  debtor_business_name?: string | null;
  vehicle_make?: string | null;
  vehicle_vin?: string | null;
  judgment_state?: string;
  judgment_expires_at?: string | null;
}

interface DebtorAsset {
  id: string;
  asset_type: string;
  verified: boolean;
  description?: string | null;
  employer_name?: string | null;
  bank_name?: string | null;
  property_address?: string | null;
}

interface EnforcementAction {
  id: string;
  action_type: string;
  status: string;
}

export interface CategoryReadiness {
  category: EnforcementCategory;
  status: CategoryStatus;
  reason?: string;
  verifiedData?: string;
  prerequisitesMet: boolean;
  missingPrerequisites?: EnforcementCategoryId[];
}

export interface ReadinessSummary {
  ready: number;
  needsIntel: number;
  available: number;
  blocked: number;
  total: number;
}

export function useEnforcementReadiness(caseId: string | undefined, caseData?: CaseData) {
  // Fetch verified assets
  const { data: verifiedAssets } = useQuery({
    queryKey: ["verified-assets-readiness", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_assets")
        .select("id, asset_type, verified, description, employer_name, bank_name, property_address")
        .eq("case_id", caseId!)
        .eq("verified", true);
      if (error) throw error;
      return data as DebtorAsset[];
    },
    enabled: !!caseId
  });

  // Fetch existing enforcement actions to check prerequisites
  const { data: enforcementActions } = useQuery({
    queryKey: ["enforcement-actions-readiness", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enforcement_actions")
        .select("id, action_type, status")
        .eq("case_id", caseId!);
      if (error) throw error;
      return data as EnforcementAction[];
    },
    enabled: !!caseId
  });

  const readiness = useMemo(() => {
    const result: CategoryReadiness[] = [];

    for (const category of enforcementCategories) {
      const readinessItem = evaluateCategoryReadiness(
        category,
        verifiedAssets || [],
        enforcementActions || [],
        caseData
      );
      result.push(readinessItem);
    }

    return result;
  }, [verifiedAssets, enforcementActions, caseData]);

  const summary = useMemo((): ReadinessSummary => {
    return {
      ready: readiness.filter(r => r.status === "ready").length,
      needsIntel: readiness.filter(r => r.status === "needs_intel").length,
      available: readiness.filter(r => r.status === "available").length,
      blocked: readiness.filter(r => r.status === "blocked").length,
      total: readiness.length
    };
  }, [readiness]);

  const getReadinessForCategory = (categoryId: EnforcementCategoryId): CategoryReadiness | undefined => {
    return readiness.find(r => r.category.id === categoryId);
  };

  return {
    readiness,
    summary,
    getReadinessForCategory,
    verifiedAssets,
    isLoading: !verifiedAssets
  };
}

function evaluateCategoryReadiness(
  category: EnforcementCategory,
  verifiedAssets: DebtorAsset[],
  enforcementActions: EnforcementAction[],
  caseData?: CaseData
): CategoryReadiness {
  // Check prerequisites first
  const missingPrerequisites: EnforcementCategoryId[] = [];
  if (category.prerequisite) {
    for (const prereq of category.prerequisite) {
      const hasCompleted = enforcementActions.some(
        a => a.action_type === prereq && ["completed", "active", "filed"].includes(a.status)
      );
      if (!hasCompleted) {
        missingPrerequisites.push(prereq);
      }
    }
  }

  const prerequisitesMet = missingPrerequisites.length === 0;

  // If prerequisites not met, status is blocked
  if (!prerequisitesMet) {
    return {
      category,
      status: "blocked",
      reason: `Requires: ${missingPrerequisites.join(", ")}`,
      prerequisitesMet: false,
      missingPrerequisites
    };
  }

  // Check if no intel is required
  if (category.requiresIntel.includes("none") || category.requiresIntel.length === 0) {
    return {
      category,
      status: "available",
      reason: "No specific intelligence required",
      prerequisitesMet: true
    };
  }

  // Check for each required intel type
  for (const intelType of category.requiresIntel) {
    const result = checkIntelAvailable(intelType, verifiedAssets, caseData);
    if (result.available) {
      return {
        category,
        status: "ready",
        verifiedData: result.details,
        prerequisitesMet: true
      };
    }
  }

  // No intel found
  return {
    category,
    status: "needs_intel",
    reason: `Requires verified ${category.requiresIntel.join(" or ")} data`,
    prerequisitesMet: true
  };
}

function checkIntelAvailable(
  intelType: string,
  verifiedAssets: DebtorAsset[],
  caseData?: CaseData
): { available: boolean; details?: string } {
  switch (intelType) {
    case "employment": {
      const employment = verifiedAssets.find(a => a.asset_type === "employment");
      if (employment) {
        return { available: true, details: employment.employer_name || employment.description || "Verified employer" };
      }
      if (caseData?.employer_name) {
        return { available: true, details: caseData.employer_name };
      }
      return { available: false };
    }

    case "bank": {
      const bank = verifiedAssets.find(a => a.asset_type === "bank_account");
      if (bank) {
        return { available: true, details: bank.bank_name || bank.description || "Verified bank account" };
      }
      if (caseData?.known_bank_name) {
        return { available: true, details: caseData.known_bank_name };
      }
      return { available: false };
    }

    case "property": {
      const property = verifiedAssets.find(a => a.asset_type === "real_property");
      if (property) {
        return { available: true, details: property.property_address || property.description || "Verified property" };
      }
      return { available: false };
    }

    case "vehicle": {
      const vehicle = verifiedAssets.find(a => a.asset_type === "vehicle");
      if (vehicle) {
        return { available: true, details: vehicle.description || "Verified vehicle" };
      }
      if (caseData?.vehicle_make || caseData?.vehicle_vin) {
        return { available: true, details: `${caseData.vehicle_make || ""} ${caseData.vehicle_vin || ""}`.trim() };
      }
      return { available: false };
    }

    case "business": {
      const business = verifiedAssets.find(a => a.asset_type === "business");
      if (business) {
        return { available: true, details: business.description || "Verified business" };
      }
      if (caseData?.debtor_business_name) {
        return { available: true, details: caseData.debtor_business_name };
      }
      return { available: false };
    }

    default:
      return { available: false };
  }
}
