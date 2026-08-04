import { ReactNode } from "react";
import { useOrganizationRole } from "@/hooks/useOrganizationRole";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ShieldAlert } from "lucide-react";

interface PermissionGateProps {
  children: ReactNode;
  permission?: "manageTeam" | "submitCases" | "viewAllCases" | "manageOrganization";
  requiredRole?: "owner" | "admin" | "member";
  fallback?: ReactNode;
  showAlert?: boolean;
}

/**
 * Component that restricts access based on organization role and permissions
 * 
 * @example
 * ```tsx
 * <PermissionGate permission="manageTeam">
 *   <Button>Invite Team Member</Button>
 * </PermissionGate>
 * ```
 */
export function PermissionGate({
  children,
  permission,
  requiredRole,
  fallback,
  showAlert = false,
}: PermissionGateProps) {
  const { role, loading, ...permissions } = useOrganizationRole();

  if (loading) {
    return null;
  }

  // Check role requirement
  if (requiredRole) {
    const roleHierarchy = { owner: 3, admin: 2, member: 1 };
    const userLevel = role ? roleHierarchy[role] : 0;
    const requiredLevel = roleHierarchy[requiredRole];

    if (userLevel < requiredLevel) {
      return fallback || (showAlert ? (
        <Alert variant="destructive">
          <ShieldAlert className="h-4 w-4" />
          <AlertDescription>
            You need {requiredRole} role or higher to access this feature.
          </AlertDescription>
        </Alert>
      ) : null);
    }
  }

  // Check specific permission
  if (permission) {
    const permissionMap = {
      manageTeam: permissions.canManageTeam,
      submitCases: permissions.canSubmitCases,
      viewAllCases: permissions.canViewAllCases,
      manageOrganization: permissions.canManageOrganization,
    };

    if (!permissionMap[permission]) {
      return fallback || (showAlert ? (
        <Alert variant="destructive">
          <ShieldAlert className="h-4 w-4" />
          <AlertDescription>
            You don't have permission to access this feature.
          </AlertDescription>
        </Alert>
      ) : null);
    }
  }

  return <>{children}</>;
}
