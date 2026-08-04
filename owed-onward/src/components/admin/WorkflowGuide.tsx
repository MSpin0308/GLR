import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Circle, ArrowRight, FileText } from "lucide-react";
import { toast } from "sonner";

interface WorkflowStep {
  id: string;
  step_name: string;
  step_description: string;
  trigger_condition: string;
  action_type: string;
  display_order: number;
}

interface WorkflowGuideProps {
  caseId: string;
  caseStatus: string;
  onActionClick?: (actionType: string) => void;
}

export function WorkflowGuide({ caseId, caseStatus, onActionClick }: WorkflowGuideProps) {
  const [steps, setSteps] = useState<WorkflowStep[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWorkflowSteps();
  }, [caseStatus]);

  const fetchWorkflowSteps = async () => {
    try {
      const { data, error } = await supabase
        .from("workflow_steps")
        .select("*")
        .eq("is_active", true)
        .order("display_order");

      if (error) throw error;
      
      setSteps(data || []);
      
      // Determine current step based on case status
      const statusMap: Record<string, number> = {
        pending_review: 0,
        contract_pending: 2,
        contract_signed: 3,
        active: 4,
        settled: 17,
        closed: 18,
      };
      
      setCurrentStepIndex(statusMap[caseStatus] || 0);
    } catch (error) {
      console.error("Error fetching workflow steps:", error);
      toast.error("Failed to load workflow guidance");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-muted-foreground">Loading workflow...</div>
        </CardContent>
      </Card>
    );
  }

  const currentStep = steps[currentStepIndex];
  const completedSteps = steps.slice(0, currentStepIndex);
  const upcomingSteps = steps.slice(currentStepIndex + 1, currentStepIndex + 4);

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-background">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-primary" />
          Case Workflow Guide
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Current Step - Highlighted */}
        {currentStep && (
          <div className="bg-primary/10 border border-primary/20 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <div className="mt-1">
                <Circle className="h-5 w-5 text-primary fill-primary animate-pulse" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="default" className="text-xs">
                    CURRENT STEP
                  </Badge>
                  <span className="font-semibold text-foreground">
                    {currentStep.step_name}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  {currentStep.step_description}
                </p>
                {currentStep.action_type && onActionClick && (
                  <Button
                    size="sm"
                    onClick={() => onActionClick(currentStep.action_type)}
                    className="gap-2"
                  >
                    Take Action <ArrowRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Completed Steps Summary */}
        {completedSteps.length > 0 && (
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
              <CheckCircle2 className="h-3 w-3" />
              <span>{completedSteps.length} steps completed</span>
            </div>
          </div>
        )}

        {/* Upcoming Steps */}
        {upcomingSteps.length > 0 && (
          <div className="space-y-2 pt-2 border-t">
            <div className="text-xs font-medium text-muted-foreground">UPCOMING STEPS</div>
            {upcomingSteps.map((step, idx) => (
              <div key={step.id} className="flex items-start gap-3 opacity-60">
                <div className="mt-1">
                  <Circle className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium text-foreground">
                    {step.step_name}
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-1">
                    {step.step_description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
