import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ChevronRight, CheckCircle2, AlertCircle, Clock, Ban, Info } from "lucide-react";
import { CategoryReadiness } from "@/hooks/useEnforcementReadiness";
import { cn } from "@/lib/utils";
import { getIntelligenceRequirements, dataSourceLabels } from "@/config/intelligenceRequirements";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface EnforcementCategoryCardProps {
  readiness: CategoryReadiness;
  onStart: (categoryId: string) => void;
  loading?: boolean;
  compact?: boolean;
}

const statusConfig = {
  ready: {
    badge: "Ready",
    variant: "default" as const,
    bgClass: "border-green-500/50 bg-green-500/5",
    icon: CheckCircle2,
    iconClass: "text-green-600"
  },
  needs_intel: {
    badge: "Needs Intel",
    variant: "secondary" as const,
    bgClass: "",
    icon: AlertCircle,
    iconClass: "text-muted-foreground"
  },
  available: {
    badge: "Available",
    variant: "outline" as const,
    bgClass: "",
    icon: Clock,
    iconClass: "text-blue-600"
  },
  blocked: {
    badge: "Blocked",
    variant: "destructive" as const,
    bgClass: "opacity-60",
    icon: Ban,
    iconClass: "text-destructive"
  }
};

export function EnforcementCategoryCard({
  readiness,
  onStart,
  loading,
  compact = false
}: EnforcementCategoryCardProps) {
  const { category, status, verifiedData, reason } = readiness;
  const config = statusConfig[status];
  const Icon = category.icon;
  const StatusIcon = config.icon;

  if (compact) {
    return (
      <div
        className={cn(
          "flex items-center justify-between p-3 rounded-lg border transition-all hover:bg-accent/50",
          config.bgClass
        )}
      >
        <div className="flex items-center gap-3">
          <div className="p-1.5 rounded bg-muted">
            <Icon className="h-4 w-4" />
          </div>
          <div>
            <p className="font-medium text-sm">{category.title}</p>
            {verifiedData && (
              <p className="text-xs text-green-600">✓ {verifiedData}</p>
            )}
            {status === "needs_intel" && (
              <p className="text-xs text-muted-foreground">{reason}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={config.variant} className="text-xs">
            <StatusIcon className={cn("h-3 w-3 mr-1", config.iconClass)} />
            {config.badge}
          </Badge>
          <Button
            size="sm"
            variant={status === "ready" ? "default" : "ghost"}
            disabled={status === "blocked" || loading}
            onClick={() => onStart(category.id)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Card
      className={cn(
        "relative overflow-hidden transition-all hover:shadow-md",
        config.bgClass
      )}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="p-2 rounded-lg bg-muted">
            <Icon className="h-5 w-5" />
          </div>
          <Badge variant={config.variant}>
            <StatusIcon className={cn("h-3 w-3 mr-1", config.iconClass)} />
            {config.badge}
          </Badge>
        </div>

        <h3 className="font-semibold mb-1">{category.title}</h3>
        <p className="text-sm text-muted-foreground mb-3">
          {category.description}
        </p>

        {verifiedData && (
          <div className="p-2 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded mb-3">
            <p className="text-xs text-green-800 dark:text-green-300 font-medium">
              ✓ Verified: {verifiedData}
            </p>
          </div>
        )}

        {status === "needs_intel" && (
          <IntelligenceRequirementsPanel categoryId={category.id} reason={reason} />
        )}

        {status === "blocked" && reason && (
          <p className="text-xs text-destructive mb-3 italic">{reason}</p>
        )}

        <div className="space-y-1 mb-4">
          <p className="text-xs font-medium text-muted-foreground">Workflow:</p>
          {category.defaultSteps.slice(0, 3).map((step, idx) => (
            <div
              key={idx}
              className="flex items-center gap-2 text-xs text-muted-foreground"
            >
              <span className="w-4 h-4 rounded-full bg-muted flex items-center justify-center text-[10px]">
                {idx + 1}
              </span>
              {step}
            </div>
          ))}
          {category.defaultSteps.length > 3 && (
            <p className="text-xs text-muted-foreground ml-6">
              +{category.defaultSteps.length - 3} more steps
            </p>
          )}
        </div>

        <Button
          className="w-full"
          variant={status === "ready" ? "default" : "outline"}
          size="sm"
          disabled={status === "blocked" || loading}
          onClick={() => onStart(category.id)}
        >
          {loading ? (
            "Loading..."
          ) : (
            <>
              {status === "ready"
                ? "Start Workflow"
                : status === "available"
                ? "Start Process"
                : status === "blocked"
                ? "Prerequisites Required"
                : "Start Anyway"}
              <ChevronRight className="h-4 w-4 ml-1" />
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}

// Sub-component to show what data is needed
function IntelligenceRequirementsPanel({ 
  categoryId, 
  reason 
}: { 
  categoryId: string; 
  reason?: string;
}) {
  const requirements = getIntelligenceRequirements(categoryId as any);
  
  if (!requirements || requirements.required.length === 0) {
    return reason ? (
      <p className="text-xs text-muted-foreground mb-3 italic">{reason}</p>
    ) : null;
  }

  return (
    <div className="p-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded mb-3">
      <div className="flex items-center gap-1 mb-2">
        <Info className="h-3 w-3 text-amber-600 dark:text-amber-400" />
        <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
          Data Needed:
        </p>
      </div>
      <ul className="space-y-1">
        {requirements.required.slice(0, 3).map((field, idx) => (
          <li key={idx} className="text-xs text-amber-700 dark:text-amber-400 flex items-center gap-1">
            <span className="w-1 h-1 rounded-full bg-amber-500" />
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="cursor-help underline decoration-dotted">
                    {field.label}
                  </span>
                </TooltipTrigger>
                <TooltipContent side="right" className="max-w-xs">
                  <p className="text-xs">{field.description}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Source: {dataSourceLabels[field.source].label}
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </li>
        ))}
        {requirements.required.length > 3 && (
          <li className="text-xs text-amber-600 dark:text-amber-500">
            +{requirements.required.length - 3} more fields
          </li>
        )}
      </ul>
    </div>
  );
}
