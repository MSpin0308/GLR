import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type OrganizationRole = "owner" | "admin" | "member" | null;

interface UseOrganizationRoleResult {
  role: OrganizationRole;
  organizationId: string | null;
  loading: boolean;
  isOwner: boolean;
  isAdmin: boolean;
  isMember: boolean;
  canManageTeam: boolean;
  canSubmitCases: boolean;
  canViewAllCases: boolean;
  canManageOrganization: boolean;
}

/**
 * Hook to get the current user's organization role and permissions
 */
export function useOrganizationRole(): UseOrganizationRoleResult {
  const [role, setRole] = useState<OrganizationRole>(null);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRole();
  }, []);

  const fetchRole = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setRole(null);
        setOrganizationId(null);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("organization_members")
        .select("role, organization_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setRole(data.role as OrganizationRole);
        setOrganizationId(data.organization_id);
      } else {
        setRole(null);
        setOrganizationId(null);
      }
    } catch (error) {
      console.error("Error fetching organization role:", error);
      setRole(null);
      setOrganizationId(null);
    } finally {
      setLoading(false);
    }
  };

  // Permission derivations
  const isOwner = role === "owner";
  const isAdmin = role === "admin";
  const isMember = role === "member";

  // Permission levels:
  // Owner: Full control
  // Admin: Manage members, submit cases, view all data
  // Member: Submit cases, view own submissions only

  const canManageTeam = isOwner || isAdmin;
  const canSubmitCases = isOwner || isAdmin || isMember;
  const canViewAllCases = isOwner || isAdmin;
  const canManageOrganization = isOwner;

  return {
    role,
    organizationId,
    loading,
    isOwner,
    isAdmin,
    isMember,
    canManageTeam,
    canSubmitCases,
    canViewAllCases,
    canManageOrganization,
  };
}
