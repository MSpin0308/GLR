import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { CheckCircle2, Circle, AlertCircle, ChevronDown, Target, MapPin, Building, Shield, BookOpen, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface WorkflowStep {
  id: string;
  label: string;
  description: string;
  isComplete: boolean;
  isCurrent: boolean;
  icon: React.ReactNode;
  action?: () => void;
  actionLabel?: string;
}

interface OverviewWorkflowGuideProps {
  hasCounty: boolean;
  hasCourtLookup: boolean;
  hasSheriffLookup: boolean;
  hasClerkLookup: boolean;
  hasRolodexSaved: boolean;
  onSetCountyClick?: () => void;
  className?: string;
}

export function OverviewWorkflowGuide({
  hasCounty,
  hasCourtLookup,
  hasSheriffLookup,
  hasClerkLookup,
  hasRolodexSaved,
  onSetCountyClick,
  className,
}: OverviewWorkflowGuideProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [isDismissed, setIsDismissed] = useState(false);

  const steps: WorkflowStep[] = [
    {
      id: "county",
      label: "Enter County",
      description: "Set the judgment county to enable court, sheriff, and clerk lookups",
      isComplete: hasCounty,
      isCurrent: !hasCounty,
      icon: <MapPin className="h-3.5 w-3.5" />,
      action: onSetCountyClick,
      actionLabel: "Set County",
    },
    {
      id: "court",
      label: "Search Court",
      description: "Look up the court information for filings",
      isComplete: hasCourtLookup,
      isCurrent: hasCounty && !hasCourtLookup,
      icon: <Building className="h-3.5 w-3.5" />,
    },
    {
      id: "sheriff",
      label: "Search Sheriff",
      description: "Find the sheriff's office for service and enforcement",
      isComplete: hasSheriffLookup,
      isCurrent: hasCounty && hasCourtLookup && !hasSheriffLookup,
      icon: <Shield className="h-3.5 w-3.5" />,
    },
    {
      id: "clerk",
      label: "Search Clerk",
      description: "Locate the clerk of courts for filings and records",
      isComplete: hasClerkLookup,
      isCurrent: hasCounty && hasCourtLookup && hasSheriffLookup && !hasClerkLookup,
      icon: <BookOpen className="h-3.5 w-3.5" />,
    },
  ];

  const completedCount = steps.filter(s => s.isComplete).length;
  const allComplete = completedCount === steps.length;

  // Don't render if dismissed or all complete
  if (isDismissed || allComplete) {
    return null;
  }

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className={className}>
      <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/20">
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-amber-100/50 dark:hover:bg-amber-900/20 transition-colors py-2.5 px-4">
            <CardTitle className="flex items-center justify-between text-sm font-medium">
              <span className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
                <Target className="h-4 w-4" />
                Case Setup Checklist
              </span>
              <div className="flex items-center gap-2">
                <Badge 
                  variant="secondary" 
                  className={cn(
                    "text-[10px] h-5 px-1.5",
                    completedCount === 0 
                      ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                      : completedCount < steps.length 
                        ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                        : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                  )}
                >
                  {completedCount}/{steps.length} complete
                </Badge>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-5 w-5 hover:bg-amber-200/50"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsDismissed(true);
                  }}
                >
                  <X className="h-3 w-3" />
                </Button>
                <ChevronDown className={cn(
                  "h-4 w-4 text-amber-600 transition-transform",
                  isOpen && "rotate-180"
                )} />
              </div>
            </CardTitle>
          </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="pt-0 pb-3 px-4">
            <div className="flex flex-wrap gap-3">
              <TooltipProvider>
                {steps.map((step, index) => (
                  <Tooltip key={step.id}>
                    <TooltipTrigger asChild>
                      <div className={cn(
                        "flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs transition-colors",
                        step.isComplete 
                          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                          : step.isCurrent
                            ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 ring-1 ring-amber-300"
                            : "bg-muted/50 text-muted-foreground"
                      )}>
                        {step.isComplete ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />
                        ) : step.isCurrent ? (
                          <AlertCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                        ) : (
                          <Circle className="h-3.5 w-3.5" />
                        )}
                        <span className="font-medium">{index + 1}. {step.label}</span>
                        {step.isCurrent && step.action && (
                          <Button 
                            variant="secondary" 
                            size="sm" 
                            className="h-5 text-[10px] px-1.5 ml-1 bg-amber-200 hover:bg-amber-300 text-amber-800"
                            onClick={step.action}
                          >
                            {step.actionLabel}
                          </Button>
                        )}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="max-w-[200px]">
                      <p>{step.description}</p>
                    </TooltipContent>
                  </Tooltip>
                ))}
              </TooltipProvider>
            </div>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
