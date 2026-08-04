import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle, Circle, Loader2 } from "lucide-react";

interface CaseProgressIndicatorProps {
  caseId: string;
  caseStatus: string;
}

interface ProgressStep {
  id: string;
  label: string;
  completed: boolean;
  current: boolean;
}

export function CaseProgressIndicator({ caseId, caseStatus }: CaseProgressIndicatorProps) {
  // Fetch case-related data to determine progress
  const { data: progressData, isLoading } = useQuery({
    queryKey: ["case-progress", caseId],
    queryFn: async () => {
      const [profileRes, assetsRes, enforcementRes, paymentsRes, contractRes] = await Promise.all([
        supabase.from("debtor_profiles").select("id", { count: "exact", head: true }).eq("case_id", caseId),
        supabase.from("debtor_assets").select("id", { count: "exact", head: true }).eq("case_id", caseId).eq("verified", true),
        supabase.from("enforcement_actions").select("id", { count: "exact", head: true }).eq("case_id", caseId),
        supabase.from("payments").select("id", { count: "exact", head: true }).eq("case_id", caseId),
        supabase.from("documents").select("id, signed_at").eq("case_id", caseId).eq("document_type", "assignment_of_judgment").maybeSingle(),
      ]);

      return {
        hasProfile: (profileRes.count || 0) > 0,
        hasVerifiedAssets: (assetsRes.count || 0) > 0,
        hasEnforcement: (enforcementRes.count || 0) > 0,
        hasPayments: (paymentsRes.count || 0) > 0,
        contractSigned: !!contractRes.data?.signed_at,
      };
    },
    enabled: !!caseId,
  });

  // Build steps with SEQUENTIAL logic - a step can only be complete if all previous steps are complete
  const getSteps = (): ProgressStep[] => {
    // Step 1: Case Accepted - Complete if not pending_review or rejected
    const isAccepted = !["pending_review", "rejected"].includes(caseStatus);
    
    // Step 2: Contract Signed - ONLY if step 1 is done AND contract is signed
    const isContractSigned = isAccepted && (
      progressData?.contractSigned || 
      ["contract_signed", "active", "settled", "closed", "legal_action"].includes(caseStatus)
    );
    
    // Step 3: Case Activated - ONLY if step 2 is done AND status is active or later
    const isActive = isContractSigned && ["active", "settled", "closed", "legal_action"].includes(caseStatus);
    
    // Step 4: Research Done - ONLY if step 3 is done AND we have profile data
    const hasResearch = isActive && (progressData?.hasProfile || false);
    
    // Step 5: Assets Verified - ONLY if step 4 is done AND we have verified assets
    const hasVerifiedAssets = hasResearch && (progressData?.hasVerifiedAssets || false);
    
    // Step 6: Enforcement Filed - ONLY if step 5 is done AND we have enforcement actions
    const hasEnforcement = hasVerifiedAssets && (progressData?.hasEnforcement || false);
    
    // Step 7: Payment Received - ONLY if step 6 is done AND we have payments
    const hasPayments = hasEnforcement && (progressData?.hasPayments || caseStatus === "settled");
    
    // Step 8: Case Closed - ONLY if we're in settled or closed status
    const isClosed = hasPayments && ["settled", "closed"].includes(caseStatus);

    // Find the first incomplete step to mark as "current"
    const steps = [
      { id: "accepted", label: "Case Accepted", completed: isAccepted },
      { id: "contract", label: "Contract Signed", completed: isContractSigned },
      { id: "activated", label: "Case Activated", completed: isActive },
      { id: "research", label: "Research Done", completed: hasResearch },
      { id: "assets", label: "Assets Verified", completed: hasVerifiedAssets },
      { id: "enforcement", label: "Enforcement Filed", completed: hasEnforcement },
      { id: "payment", label: "Payment Received", completed: hasPayments },
      { id: "closed", label: "Case Closed", completed: isClosed },
    ];

    // Mark the first incomplete step as current
    let foundCurrent = false;
    return steps.map(step => {
      const isCurrent = !step.completed && !foundCurrent;
      if (isCurrent) foundCurrent = true;
      return { ...step, current: isCurrent };
    });
  };

  const steps = getSteps();
  const completedCount = steps.filter(s => s.completed).length;
  const progressPercent = (completedCount / steps.length) * 100;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-4">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">Case Progress</span>
        <span className="text-muted-foreground">{completedCount}/{steps.length} steps</span>
      </div>
      
      {/* Progress Bar */}
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div 
          className="h-full bg-primary transition-all duration-500"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Steps */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {steps.map((step) => (
          <div key={step.id} className="flex items-center gap-1">
            {step.completed ? (
              <CheckCircle className="h-3 w-3 text-green-600" />
            ) : step.current ? (
              <Circle className="h-3 w-3 text-primary fill-primary/20" />
            ) : (
              <Circle className="h-3 w-3 text-muted-foreground" />
            )}
            <span className={
              step.completed 
                ? "text-foreground" 
                : step.current 
                  ? "text-primary font-medium" 
                  : "text-muted-foreground"
            }>
              {step.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
