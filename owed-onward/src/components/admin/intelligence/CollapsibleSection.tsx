import { ReactNode, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { ChevronDown, CheckCircle2, AlertCircle, LucideIcon, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface CollapsibleSectionProps {
  title: string;
  icon?: LucideIcon;
  children: ReactNode;
  defaultOpen?: boolean;
  
  // Status indicators
  itemCount?: number;
  pendingCount?: number;
  verifiedCount?: number;
  hasWarning?: boolean;
  warningText?: string;
  customBadge?: ReactNode;
  
  // Tooltip for header
  tooltip?: string;
  
  className?: string;
}

export function CollapsibleSection({
  title,
  icon: Icon,
  children,
  defaultOpen = false,
  itemCount,
  pendingCount,
  verifiedCount,
  hasWarning,
  warningText,
  customBadge,
  tooltip,
  className,
}: CollapsibleSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const hasContent = (itemCount ?? 0) > 0;
  const allVerified = hasContent && verifiedCount === itemCount && (pendingCount ?? 0) === 0;

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className={className}>
      <Card className="overflow-hidden">
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors py-2.5 px-4">
            <CardTitle className="flex items-center justify-between text-sm font-medium">
              <span className="flex items-center gap-2">
                {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
                {title}
                {tooltip && (
                  <TooltipProvider delayDuration={300}>
                    <Tooltip>
                      <TooltipTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground/60 hover:text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent side="right" className="max-w-xs">
                        <p className="text-xs">{tooltip}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )}
              </span>
              
              <div className="flex items-center gap-2">
                {/* Custom badge (e.g., tier recommendation) */}
                {customBadge}
                
                {/* Warning indicator */}
                {hasWarning && (
                  <Badge variant="destructive" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30 text-[10px] h-5">
                    <AlertCircle className="h-3 w-3 mr-1" />
                    {warningText || 'Warning'}
                  </Badge>
                )}
                
                {/* Pending review count */}
                {(pendingCount ?? 0) > 0 && (
                  <Badge className="bg-amber-500 hover:bg-amber-600 text-white text-[10px] h-5 px-1.5">
                    {pendingCount} pending
                  </Badge>
                )}
                
                {/* Verified indicator */}
                {allVerified && (
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                )}
                
                {/* Item count */}
                {(itemCount ?? 0) > 0 && (
                  <Badge variant="secondary" className="text-[10px] h-5 px-1.5">
                    {itemCount}
                  </Badge>
                )}
                
                {/* Empty state */}
                {(itemCount ?? 0) === 0 && !hasWarning && (
                  <span className="text-[10px] text-muted-foreground">Empty</span>
                )}
                
                <ChevronDown className={cn(
                  "h-4 w-4 text-muted-foreground transition-transform",
                  isOpen && "rotate-180"
                )} />
              </div>
            </CardTitle>
          </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="pt-0 pb-3 px-4">
            {children}
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
