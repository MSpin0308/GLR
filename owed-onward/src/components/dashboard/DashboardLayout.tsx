import { ReactNode, useState } from "react";
import { DashboardSidebar } from "./DashboardSidebar";
import { cn } from "@/lib/utils";
import WednesdayChat from "@/components/WednesdayChat";
import { useAgentContext } from "@/hooks/useAgentContext";

interface DashboardLayoutProps {
  userRole: "admin" | "creditor" | "debtor";
  children: ReactNode;
}

export function DashboardLayout({ userRole, children }: DashboardLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const agentCtx = useAgentContext(userRole);

  return (
    <div className="flex min-h-screen w-full bg-background">
      <DashboardSidebar
        userRole={userRole}
        onCollapsedChange={setSidebarCollapsed}
      />
      <main
        className={cn(
          "flex-1 transition-all duration-300",
          "lg:ml-64",
          sidebarCollapsed ? "lg:ml-16" : "lg:ml-64",
          "ml-0 pt-16 lg:pt-0"
        )}
      >
        <div className="p-4 md:p-6">
          {children}
        </div>
      </main>

      {/* Wednesday Chat — auto-enriched with case context */}
      {(userRole === "admin" || userRole === "creditor") && (
        <WednesdayChat
          agentId={userRole === "creditor" ? "success" : "main"}
          agentName={userRole === "creditor" ? "Support" : "Wednesday"}
          pageContext={{
            page_name: agentCtx.page_name,
            case_id: agentCtx.case_id,
            user_role: agentCtx.user_role,
            ...(agentCtx.case_summary ? { case_summary: agentCtx.case_summary } : {}),
          }}
          hideOnPaths={["/auth"]}
        />
      )}
    </div>
  );
}
