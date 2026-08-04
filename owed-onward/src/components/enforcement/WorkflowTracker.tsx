import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { WorkflowStepCard } from "./WorkflowStepCard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Play, CheckCircle2, Clock, ListChecks, RefreshCw,
  ChevronRight, AlertCircle
} from "lucide-react";
import { useState, useEffect } from "react";

interface Procedure {
  id: string;
  step_number: number;
  step_name: string;
  step_description: string | null;
  performed_by: string | null;
  step_type: string | null;
  requires_court_filing: boolean | null;
  filing_method: string | null;
  documents_submitted: string[] | null;
  court_processing_time: string | null;
  court_returns: string | null;
  blocked_until: string | null;
  blocking_event_type: string | null;
  blocking_days: number | null;
  requires_debtor_notice: boolean | null;
  notice_type: string | null;
  notice_wait_days: number | null;
  debtor_can_respond: string | null;
  if_debtor_responds: string | null;
  if_debtor_silent: string | null;
  court_fee_amount: number | null;
  sheriff_fee_amount: number | null;
  requires_generated_document: boolean | null;
  generated_document_types: string[] | null;
  common_mistakes: string | null;
  tips: string | null;
  trigger_to_next_step?: string | null;
  garnishee_fee_amount?: number | null;
  tags?: string[] | null;
}

interface StepStatus {
  id: string;
  step_number: number;
  step_name: string;
  status: 'pending' | 'in_progress' | 'blocked' | 'completed' | 'skipped';
  started_at?: string;
  completed_at?: string;
  blocked_until_date?: string;
  blocking_reason?: string;
  notes?: string;
}

interface WorkflowTrackerProps {
  caseId: string;
  enforcementActionId: string;
  enforcementType: string;
  stateCode: string;
  onGenerateDocument?: (docType: string) => void;
  generatingDoc?: string | null;
}

const TRACK_OPTIONS = [
  { value: "track_1", label: "Track 1: Sheriff Wage Levy", description: "12 steps via sheriff" },
  { value: "track_2", label: "Track 2: Direct Garnishment Summons", description: "5 steps, serve employer directly" },
];

export function WorkflowTracker({
  caseId,
  enforcementActionId,
  enforcementType,
  stateCode,
  onGenerateDocument,
  generatingDoc,
}: WorkflowTrackerProps) {
  const queryClient = useQueryClient();
  const [selectedTrack, setSelectedTrack] = useState<string | null>(null);

  // Fetch enforcement action to get current track
  const { data: enforcementAction } = useQuery({
    queryKey: ["enforcement-action", enforcementActionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enforcement_actions")
        .select("*")
        .eq("id", enforcementActionId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!enforcementActionId,
  });

  // Set track from enforcement action
  useEffect(() => {
    if (enforcementAction?.workflow_track) {
      setSelectedTrack(enforcementAction.workflow_track);
    }
  }, [enforcementAction]);

  // Determine if this is MN wage garnishment (needs track selection)
  const needsTrackSelection = stateCode === "MN" && 
    (enforcementType === "wage_garnishment" || enforcementType === "wage-garnishment");

  // Build the enforcement_type query filter
  const getEnforcementTypeFilter = () => {
    if (needsTrackSelection && selectedTrack) {
      return `wage_garnishment_${selectedTrack}`;
    }
    return enforcementType.replace("-", "_");
  };

  // Fetch procedures from database
  const { data: procedures, isLoading: proceduresLoading } = useQuery({
    queryKey: ["enforcement-procedures", stateCode, getEnforcementTypeFilter()],
    queryFn: async () => {
      const enfType = getEnforcementTypeFilter();
      const { data, error } = await supabase
        .from("enforcement_procedures")
        .select("*")
        .eq("state_code", stateCode)
        .eq("enforcement_type", enfType)
        .order("step_number");
      
      if (error) throw error;
      return data as Procedure[];
    },
    enabled: !!stateCode && (!needsTrackSelection || !!selectedTrack),
  });

  // Fetch step statuses for this enforcement action
  const { data: stepStatuses, isLoading: statusesLoading } = useQuery({
    queryKey: ["enforcement-action-steps", enforcementActionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enforcement_action_steps")
        .select("*")
        .eq("enforcement_action_id", enforcementActionId)
        .order("step_number");
      
      if (error) throw error;
      return data as StepStatus[];
    },
    enabled: !!enforcementActionId,
  });

  // Update track mutation
  const updateTrack = useMutation({
    mutationFn: async (track: string) => {
      const { error } = await supabase
        .from("enforcement_actions")
        .update({ workflow_track: track })
        .eq("id", enforcementActionId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["enforcement-action", enforcementActionId] });
      toast.success("Workflow track selected");
    },
  });

  // Initialize steps mutation
  const initializeSteps = useMutation({
    mutationFn: async (procs: Procedure[]) => {
      const steps = procs.map(proc => ({
        enforcement_action_id: enforcementActionId,
        procedure_id: proc.id,
        step_number: proc.step_number,
        step_name: proc.step_name,
        status: 'pending' as const,
      }));

      const { error } = await supabase
        .from("enforcement_action_steps")
        .insert(steps);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["enforcement-action-steps", enforcementActionId] });
      toast.success("Workflow steps initialized");
    },
  });

  // Complete step mutation
  const completeStep = useMutation({
    mutationFn: async (stepNumber: number) => {
      const { data: user } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from("enforcement_action_steps")
        .update({ 
          status: 'completed',
          completed_at: new Date().toISOString(),
          completed_by: user.user?.id,
        })
        .eq("enforcement_action_id", enforcementActionId)
        .eq("step_number", stepNumber);
      
      if (error) throw error;

      // Start next step if exists
      const nextStepNumber = stepNumber + 1;
      const nextStep = procedures?.find(p => p.step_number === nextStepNumber);
      if (nextStep) {
        await supabase
          .from("enforcement_action_steps")
          .update({ 
            status: 'in_progress',
            started_at: new Date().toISOString(),
          })
          .eq("enforcement_action_id", enforcementActionId)
          .eq("step_number", nextStepNumber);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["enforcement-action-steps", enforcementActionId] });
      toast.success("Step completed");
    },
  });

  // Start step mutation
  const startStep = useMutation({
    mutationFn: async (stepNumber: number) => {
      const { error } = await supabase
        .from("enforcement_action_steps")
        .update({ 
          status: 'in_progress',
          started_at: new Date().toISOString(),
        })
        .eq("enforcement_action_id", enforcementActionId)
        .eq("step_number", stepNumber);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["enforcement-action-steps", enforcementActionId] });
      toast.success("Step started");
    },
  });

  // Manual unblock mutation - for when user marks document as received
  const manualUnblock = useMutation({
    mutationFn: async (stepNumber: number) => {
      const { error } = await supabase
        .from("enforcement_action_steps")
        .update({ 
          status: 'in_progress',
          blocked_until_date: null,
          blocking_reason: null,
          notes: `Manually unblocked at ${new Date().toISOString()}`,
        })
        .eq("enforcement_action_id", enforcementActionId)
        .eq("step_number", stepNumber);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["enforcement-action-steps", enforcementActionId] });
      toast.success("Step unblocked - marked as received");
    },
  });

  const handleTrackChange = (track: string) => {
    setSelectedTrack(track);
    updateTrack.mutate(track);
  };

  const handleInitializeSteps = () => {
    if (procedures && procedures.length > 0) {
      initializeSteps.mutate(procedures);
    }
  };

  // Get step status by step number
  const getStepStatus = (stepNumber: number): StepStatus | undefined => {
    return stepStatuses?.find(s => s.step_number === stepNumber);
  };

  // Find current step (first non-completed step)
  const currentStepNumber = procedures?.find(p => {
    const status = getStepStatus(p.step_number);
    return !status || status.status !== 'completed';
  })?.step_number || 0;

  // Calculate progress
  const completedSteps = stepStatuses?.filter(s => s.status === 'completed').length || 0;
  const totalSteps = procedures?.length || 0;
  const progressPercent = totalSteps > 0 ? (completedSteps / totalSteps) * 100 : 0;

  // Calculate total fees
  const totalFees = procedures?.reduce((sum, p) => {
    return sum + (p.court_fee_amount || 0) + (p.sheriff_fee_amount || 0) + (p.garnishee_fee_amount || 0);
  }, 0) || 0;

  if (proceduresLoading || statusesLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    );
  }

  // Track selection for MN wage garnishment
  if (needsTrackSelection && !selectedTrack) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ListChecks className="h-5 w-5" />
            Select Workflow Track
          </CardTitle>
          <CardDescription>
            Minnesota wage garnishment has two paths. Choose based on your situation.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {TRACK_OPTIONS.map((option) => (
            <button
              key={option.value}
              onClick={() => handleTrackChange(option.value)}
              className="w-full p-4 text-left border rounded-lg hover:border-primary hover:bg-primary/5 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium">{option.label}</h3>
                  <p className="text-sm text-muted-foreground">{option.description}</p>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground" />
              </div>
            </button>
          ))}
        </CardContent>
      </Card>
    );
  }

  // No procedures found
  if (!procedures || procedures.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-amber-500" />
            No Procedures Found
          </CardTitle>
          <CardDescription>
            No workflow procedures are configured for {stateCode} {enforcementType.replace(/_/g, " ")}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Contact your administrator to add procedures for this enforcement type.
          </p>
        </CardContent>
      </Card>
    );
  }

  // Steps not initialized yet
  if (!stepStatuses || stepStatuses.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Play className="h-5 w-5" />
            Initialize Workflow
          </CardTitle>
          <CardDescription>
            {procedures.length} steps found for {stateCode} {enforcementType.replace(/_/g, " ")}
            {needsTrackSelection && selectedTrack && (
              <Badge variant="secondary" className="ml-2">
                {TRACK_OPTIONS.find(t => t.value === selectedTrack)?.label}
              </Badge>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold">{procedures.length}</div>
              <div className="text-xs text-muted-foreground">Total Steps</div>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold">${totalFees.toFixed(0)}</div>
              <div className="text-xs text-muted-foreground">Est. Fees</div>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold">
                {procedures.filter(p => p.requires_court_filing).length}
              </div>
              <div className="text-xs text-muted-foreground">Court Filings</div>
            </div>
          </div>
          
          <Button 
            onClick={handleInitializeSteps} 
            className="w-full"
            disabled={initializeSteps.isPending}
          >
            {initializeSteps.isPending ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Play className="h-4 w-4 mr-2" />
            )}
            Start Workflow ({procedures.length} steps)
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Progress Header */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <span className="font-medium">{completedSteps} of {totalSteps} steps complete</span>
            </div>
            {needsTrackSelection && selectedTrack && (
              <Badge variant="secondary">
                {TRACK_OPTIONS.find(t => t.value === selectedTrack)?.label}
              </Badge>
            )}
          </div>
          <Progress value={progressPercent} className="h-3" />
          <div className="flex justify-between text-xs text-muted-foreground mt-1">
            <span>Started</span>
            <span>{Math.round(progressPercent)}%</span>
            <span>Complete</span>
          </div>
        </CardContent>
      </Card>

      {/* Step Cards */}
      <ScrollArea className="h-[600px] pr-4">
        <div className="space-y-4">
          {procedures.map((procedure) => {
            const stepStatus = getStepStatus(procedure.step_number);
            const isCurrentStep = procedure.step_number === currentStepNumber;

            return (
              <WorkflowStepCard
                key={procedure.id}
                procedure={procedure}
                stepStatus={stepStatus}
                isCurrentStep={isCurrentStep}
                onComplete={() => completeStep.mutate(procedure.step_number)}
                onStartStep={() => startStep.mutate(procedure.step_number)}
                onManualUnblock={() => manualUnblock.mutate(procedure.step_number)}
                onGenerateDocument={onGenerateDocument}
                generatingDoc={generatingDoc}
              />
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
