import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Clock, Lock, AlertCircle, CheckCircle2 } from "lucide-react";
import { differenceInDays, differenceInHours, format, addDays, parseISO } from "date-fns";

interface StepStatus {
  status: 'pending' | 'in_progress' | 'blocked' | 'completed' | 'skipped';
  started_at?: string;
  completed_at?: string;
  blocked_until_date?: string;
  blocking_reason?: string;
}

interface BlockingStatusBadgeProps {
  blockedUntil?: string | null;
  blockingDays?: number | null;
  blockingEventType?: string | null;
  stepStatus?: StepStatus;
  startDate?: string; // When the blocking period started (e.g., service date)
}

export function BlockingStatusBadge({
  blockedUntil,
  blockingDays,
  blockingEventType,
  stepStatus,
  startDate,
}: BlockingStatusBadgeProps) {
  // If we have a specific blocked_until_date in status, use that
  const blockedUntilDate = stepStatus?.blocked_until_date 
    ? parseISO(stepStatus.blocked_until_date) 
    : startDate && blockingDays 
      ? addDays(parseISO(startDate), blockingDays)
      : null;

  const now = new Date();
  const isTimeBlocking = blockingEventType === 'time_passed' && blockingDays;
  
  // Calculate progress and remaining time
  let progress = 0;
  let remainingDays = 0;
  let remainingHours = 0;
  let isUnblocked = false;

  if (blockedUntilDate) {
    if (blockedUntilDate <= now) {
      isUnblocked = true;
      progress = 100;
    } else {
      remainingDays = differenceInDays(blockedUntilDate, now);
      remainingHours = differenceInHours(blockedUntilDate, now) % 24;
      
      if (startDate && blockingDays) {
        const totalDays = blockingDays;
        const elapsedDays = differenceInDays(now, parseISO(startDate));
        progress = Math.min(100, Math.max(0, (elapsedDays / totalDays) * 100));
      }
    }
  }

  // For event-based blocking
  if (blockingEventType === 'document_received' || blockingEventType === 'court_approval') {
    return (
      <div className="p-3 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg">
        <div className="flex items-start gap-3">
          <Lock className="h-5 w-5 text-orange-600 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-medium text-sm text-orange-800 dark:text-orange-300">
              Waiting for Event
            </h4>
            <p className="text-sm text-orange-700 dark:text-orange-400 mt-1">
              {blockedUntil || `Blocked until: ${blockingEventType?.replace(/_/g, " ")}`}
            </p>
            {stepStatus?.blocking_reason && (
              <p className="text-xs text-muted-foreground mt-1">
                {stepStatus.blocking_reason}
              </p>
            )}
            <Badge variant="outline" className="mt-2 text-orange-700 border-orange-300">
              <AlertCircle className="h-3 w-3 mr-1" />
              Manual Action Required
            </Badge>
          </div>
        </div>
      </div>
    );
  }

  // For time-based blocking
  if (isTimeBlocking) {
    if (isUnblocked) {
      return (
        <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            <div className="flex-1">
              <h4 className="font-medium text-sm text-green-800 dark:text-green-300">
                Waiting Period Complete
              </h4>
              <p className="text-sm text-green-700 dark:text-green-400">
                {blockingDays} day waiting period has passed. Ready to proceed.
              </p>
            </div>
            <Badge variant="default" className="bg-green-600">
              Unblocked
            </Badge>
          </div>
        </div>
      );
    }

    return (
      <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
        <div className="flex items-start gap-3">
          <Clock className="h-5 w-5 text-amber-600 mt-0.5" />
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-sm text-amber-800 dark:text-amber-300">
                Mandatory Waiting Period
              </h4>
              <Badge variant="outline" className="text-amber-700 border-amber-300">
                {remainingDays > 0 
                  ? `${remainingDays}d ${remainingHours}h remaining`
                  : `${remainingHours}h remaining`
                }
              </Badge>
            </div>
            
            <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
              {blockedUntil || `Must wait ${blockingDays} days before proceeding`}
            </p>
            
            {blockedUntilDate && (
              <p className="text-xs text-muted-foreground mt-1">
                Unblocks: {format(blockedUntilDate, "MMMM d, yyyy 'at' h:mm a")}
              </p>
            )}
            
            {/* Progress bar */}
            <div className="mt-3">
              <Progress value={progress} className="h-2" />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>Started</span>
                <span>{Math.round(progress)}% complete</span>
                <span>Day {blockingDays}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Generic blocked message
  if (blockedUntil) {
    return (
      <div className="p-3 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg">
        <div className="flex items-start gap-3">
          <Lock className="h-5 w-5 text-orange-600 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-medium text-sm text-orange-800 dark:text-orange-300">
              Step Blocked
            </h4>
            <p className="text-sm text-orange-700 dark:text-orange-400 mt-1">
              {blockedUntil}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
