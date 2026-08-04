import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { 
  CheckCircle2, Clock, Lock, FileText, Building2, Gavel, 
  User, Truck, DollarSign, AlertTriangle, ChevronDown, 
  ChevronRight, Sparkles, ExternalLink
} from "lucide-react";
import { useState } from "react";
import { BlockingStatusBadge } from "./BlockingStatusBadge";

interface Procedure {
  id: string;
  step_number: number | string;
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
  garnishee_fee_amount?: number | null;
  requires_generated_document: boolean | null;
  generated_document_types: string[] | null;
  common_mistakes: string | null;
  tips: string | null;
  trigger_to_next_step?: string | null;
}

interface StepStatus {
  status: 'pending' | 'in_progress' | 'blocked' | 'completed' | 'skipped';
  started_at?: string;
  completed_at?: string;
  blocked_until_date?: string;
  blocking_reason?: string;
}

interface WorkflowStepCardProps {
  procedure: Procedure;
  stepStatus?: StepStatus;
  isCurrentStep: boolean;
  onComplete?: () => void;
  onGenerateDocument?: (docType: string) => void;
  onStartStep?: () => void;
  onManualUnblock?: () => void;
  generatingDoc?: string | null;
  compact?: boolean;
}

const performerIcons: Record<string, React.ElementType> = {
  creditor: User,
  court: Gavel,
  sheriff: Building2,
  employer: Building2,
  bank: Building2,
  process_server: Truck,
};

const stepTypeColors: Record<string, string> = {
  preparation: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  filing: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  service: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  waiting: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  court_action: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  collection: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  notification: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-300",
  decision: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
};

export function WorkflowStepCard({
  procedure,
  stepStatus,
  isCurrentStep,
  onComplete,
  onGenerateDocument,
  onStartStep,
  onManualUnblock,
  generatingDoc,
  compact = false,
}: WorkflowStepCardProps) {
  const [isExpanded, setIsExpanded] = useState(isCurrentStep);
  
  const status = stepStatus?.status || 'pending';
  const PerformerIcon = procedure.performed_by 
    ? performerIcons[procedure.performed_by] || User 
    : User;
  
  const totalFees = (procedure.court_fee_amount || 0) + 
                    (procedure.sheriff_fee_amount || 0) + 
                    (procedure.garnishee_fee_amount || 0);

  const getStatusIcon = () => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="h-5 w-5 text-green-600" />;
      case 'in_progress':
        return <Clock className="h-5 w-5 text-blue-600 animate-pulse" />;
      case 'blocked':
        return <Lock className="h-5 w-5 text-orange-600" />;
      case 'skipped':
        return <CheckCircle2 className="h-5 w-5 text-muted-foreground" />;
      default:
        return <div className="h-5 w-5 rounded-full border-2 border-muted-foreground" />;
    }
  };

  const getCardClasses = () => {
    const baseClasses = "transition-all duration-200";
    if (status === 'completed') return `${baseClasses} opacity-75 bg-muted/30`;
    if (isCurrentStep) return `${baseClasses} ring-2 ring-primary shadow-lg`;
    if (status === 'blocked') return `${baseClasses} border-orange-300 bg-orange-50/50 dark:bg-orange-900/10`;
    return baseClasses;
  };

  if (compact) {
    return (
      <div className={`flex items-center gap-3 p-3 rounded-lg border ${getCardClasses()}`}>
        {getStatusIcon()}
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm truncate">{procedure.step_name}</p>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {procedure.performed_by && (
              <span className="capitalize">{procedure.performed_by}</span>
            )}
            {totalFees > 0 && (
              <span className="flex items-center gap-1">
                <DollarSign className="h-3 w-3" />
                ${totalFees.toFixed(0)}
              </span>
            )}
          </div>
        </div>
        {isCurrentStep && onComplete && (
          <Button size="sm" onClick={onComplete}>Complete</Button>
        )}
      </div>
    );
  }

  return (
    <Card className={getCardClasses()}>
      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
            <div className="flex items-start gap-4">
              <div className="mt-1">{getStatusIcon()}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <CardTitle className="text-base">
                    Step {procedure.step_number}: {procedure.step_name}
                  </CardTitle>
                  {procedure.step_type && (
                    <Badge className={stepTypeColors[procedure.step_type] || "bg-gray-100"}>
                      {procedure.step_type.replace(/_/g, " ")}
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                  {procedure.step_description}
                </p>
                
                {/* Quick info row */}
                <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                  {procedure.performed_by && (
                    <div className="flex items-center gap-1">
                      <PerformerIcon className="h-3 w-3" />
                      <span className="capitalize">{procedure.performed_by}</span>
                    </div>
                  )}
                  {totalFees > 0 && (
                    <div className="flex items-center gap-1">
                      <DollarSign className="h-3 w-3" />
                      <span>${totalFees.toFixed(2)} fees</span>
                    </div>
                  )}
                  {procedure.blocking_days && (
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      <span>{procedure.blocking_days} day wait</span>
                    </div>
                  )}
                  {procedure.requires_court_filing && (
                    <Badge variant="outline" className="text-xs">
                      <Gavel className="h-3 w-3 mr-1" />
                      Court Filing
                    </Badge>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {isCurrentStep && status !== 'completed' && (
                  <Badge variant="default" className="animate-pulse">Current</Badge>
                )}
                {isExpanded ? (
                  <ChevronDown className="h-5 w-5 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                )}
              </div>
            </div>
          </CardHeader>
        </CollapsibleTrigger>
        
        <CollapsibleContent>
          <CardContent className="pt-0 space-y-4">
            {/* Blocking Status */}
            {(procedure.blocked_until || status === 'blocked') && (
              <BlockingStatusBadge 
                blockedUntil={procedure.blocked_until}
                blockingDays={procedure.blocking_days}
                blockingEventType={procedure.blocking_event_type}
                stepStatus={stepStatus}
              />
            )}

            {/* Court Interaction Details */}
            {procedure.requires_court_filing && (
              <div className="p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg space-y-2">
                <h4 className="font-medium text-sm flex items-center gap-2">
                  <Gavel className="h-4 w-4" />
                  Court Interaction
                </h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {procedure.filing_method && (
                    <div>
                      <span className="text-muted-foreground">Filing Method:</span>
                      <span className="ml-2 capitalize">{procedure.filing_method.replace(/_/g, " ")}</span>
                    </div>
                  )}
                  {procedure.court_processing_time && (
                    <div>
                      <span className="text-muted-foreground">Processing:</span>
                      <span className="ml-2">{procedure.court_processing_time}</span>
                    </div>
                  )}
                  {procedure.court_returns && (
                    <div>
                      <span className="text-muted-foreground">Court Returns:</span>
                      <span className="ml-2 capitalize">{procedure.court_returns.replace(/_/g, " ")}</span>
                    </div>
                  )}
                </div>
                {procedure.documents_submitted && procedure.documents_submitted.length > 0 && (
                  <div>
                    <span className="text-muted-foreground text-sm">Documents to Submit:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {procedure.documents_submitted.map((doc, idx) => (
                        <Badge key={idx} variant="secondary" className="text-xs">
                          <FileText className="h-3 w-3 mr-1" />
                          {doc.replace(/_/g, " ")}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Debtor Notice Details */}
            {procedure.requires_debtor_notice && (
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg space-y-2">
                <h4 className="font-medium text-sm flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Debtor Notice Required
                </h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {procedure.notice_type && (
                    <div>
                      <span className="text-muted-foreground">Notice Type:</span>
                      <span className="ml-2 capitalize">{procedure.notice_type.replace(/_/g, " ")}</span>
                    </div>
                  )}
                  {procedure.notice_wait_days && (
                    <div>
                      <span className="text-muted-foreground">Wait Period:</span>
                      <span className="ml-2">{procedure.notice_wait_days} days</span>
                    </div>
                  )}
                </div>
                {procedure.debtor_can_respond && (
                  <div className="text-sm">
                    <span className="text-muted-foreground">Debtor May:</span>
                    <span className="ml-2 capitalize">{procedure.debtor_can_respond.replace(/_/g, " ")}</span>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {procedure.if_debtor_responds && (
                    <div>
                      <span className="text-muted-foreground">If Responds:</span>
                      <span className="ml-2">{procedure.if_debtor_responds}</span>
                    </div>
                  )}
                  {procedure.if_debtor_silent && (
                    <div>
                      <span className="text-muted-foreground">If Silent:</span>
                      <span className="ml-2">{procedure.if_debtor_silent}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Fees Breakdown */}
            {totalFees > 0 && (
              <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <h4 className="font-medium text-sm flex items-center gap-2 mb-2">
                  <DollarSign className="h-4 w-4" />
                  Fees for This Step
                </h4>
                <div className="flex flex-wrap gap-4 text-sm">
                  {procedure.court_fee_amount && procedure.court_fee_amount > 0 && (
                    <div>
                      <span className="text-muted-foreground">Court Fee:</span>
                      <span className="ml-2 font-medium">${procedure.court_fee_amount.toFixed(2)}</span>
                    </div>
                  )}
                  {procedure.sheriff_fee_amount && procedure.sheriff_fee_amount > 0 && (
                    <div>
                      <span className="text-muted-foreground">Sheriff Fee:</span>
                      <span className="ml-2 font-medium">${procedure.sheriff_fee_amount.toFixed(2)}</span>
                    </div>
                  )}
                  {procedure.garnishee_fee_amount && procedure.garnishee_fee_amount > 0 && (
                    <div>
                      <span className="text-muted-foreground">Garnishee Fee:</span>
                      <span className="ml-2 font-medium">${procedure.garnishee_fee_amount.toFixed(2)}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* AI Document Generation */}
            {procedure.requires_generated_document && procedure.generated_document_types && procedure.generated_document_types.length > 0 && (
              <div className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                <h4 className="font-medium text-sm flex items-center gap-2 mb-2">
                  <Sparkles className="h-4 w-4" />
                  Documents to Generate
                </h4>
                <div className="flex flex-wrap gap-2">
                  {procedure.generated_document_types.map((docType) => (
                    <TooltipProvider key={docType}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onGenerateDocument?.(docType)}
                            disabled={!!generatingDoc}
                            className="gap-2"
                          >
                            {generatingDoc === docType ? (
                              <Clock className="h-3 w-3 animate-spin" />
                            ) : (
                              <Sparkles className="h-3 w-3" />
                            )}
                            Generate {docType.replace(/_/g, " ")}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          AI will generate this document using case data
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  ))}
                </div>
              </div>
            )}

            {/* Tips & Common Mistakes */}
            {(procedure.tips || procedure.common_mistakes) && (
              <div className="p-3 bg-muted/50 rounded-lg space-y-2">
                {procedure.tips && (
                  <div>
                    <h4 className="font-medium text-sm flex items-center gap-2 text-green-700 dark:text-green-400">
                      <CheckCircle2 className="h-4 w-4" />
                      Tips
                    </h4>
                    <p className="text-sm text-muted-foreground">{procedure.tips}</p>
                  </div>
                )}
                {procedure.common_mistakes && (
                  <div>
                    <h4 className="font-medium text-sm flex items-center gap-2 text-orange-700 dark:text-orange-400">
                      <AlertTriangle className="h-4 w-4" />
                      Common Mistakes to Avoid
                    </h4>
                    <p className="text-sm text-muted-foreground">{procedure.common_mistakes}</p>
                  </div>
                )}
              </div>
            )}

            {/* Trigger to Next Step */}
            {procedure.trigger_to_next_step && (
              <div className="p-3 border-l-4 border-primary bg-primary/5 rounded-r-lg">
                <h4 className="font-medium text-sm flex items-center gap-2">
                  <ExternalLink className="h-4 w-4" />
                  What Unblocks Next Step
                </h4>
                <p className="text-sm text-muted-foreground mt-1">{procedure.trigger_to_next_step}</p>
              </div>
            )}

            {/* Action Buttons */}
            {isCurrentStep && status !== 'completed' && (
              <div className="flex gap-2 pt-2">
                {status === 'pending' && onStartStep && (
                  <Button onClick={onStartStep} variant="outline">
                    Start This Step
                  </Button>
                )}
                {status === 'blocked' && onManualUnblock && (
                  <Button onClick={onManualUnblock} variant="outline" className="gap-2">
                    <CheckCircle2 className="h-4 w-4" />
                    Mark as Received / Unblock
                  </Button>
                )}
                {(status === 'in_progress' || status === 'pending') && onComplete && (
                  <Button onClick={onComplete}>
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Mark Complete
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}
