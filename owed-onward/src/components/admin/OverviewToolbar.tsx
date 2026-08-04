import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { 
  FileText, 
  Camera, 
  MapPin, 
  Building, 
  Shield, 
  BookOpen, 
  Users, 
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Trophy,
  Clock
} from "lucide-react";
import { cn } from "@/lib/utils";

interface OverviewToolbarProps {
  submittedPercent: number;
  currentIntelPercent: number;
  photoCount: number;
  hasCounty: boolean;
  hasCourtLookup: boolean;
  hasSheriffLookup: boolean;
  hasClerkLookup: boolean;
  conflictCount: number;
  pendingSupplementCount: number;
  queuePosition?: number;
  hasPrecedence?: boolean;
  onConflictClick?: () => void;
  onSupplementClick?: () => void;
}

export function OverviewToolbar({
  submittedPercent,
  currentIntelPercent,
  photoCount,
  hasCounty,
  hasCourtLookup,
  hasSheriffLookup,
  hasClerkLookup,
  conflictCount,
  pendingSupplementCount,
  queuePosition,
  hasPrecedence,
  onConflictClick,
  onSupplementClick,
}: OverviewToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 p-2.5 bg-muted/30 rounded-lg border">
      <TooltipProvider delayDuration={300}>
        {/* Submitted Completeness */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge 
              variant="secondary" 
              className={cn(
                "gap-1.5 cursor-help",
                submittedPercent >= 70 
                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                  : submittedPercent >= 40
                    ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                    : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
              )}
            >
              <FileText className="h-3 w-3" />
              Submitted {submittedPercent.toFixed(0)}%
            </Badge>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="font-medium">Creditor Submission Completeness</p>
            <p className="text-xs text-muted-foreground">Percentage of debtor identity fields filled out by the client during case submission. Higher % = more data to work with. Target: 70%+</p>
          </TooltipContent>
        </Tooltip>

        {/* Current Intel Completeness */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge 
              variant="secondary" 
              className={cn(
                "gap-1.5 cursor-help",
                currentIntelPercent >= 70 
                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                  : currentIntelPercent >= 40
                    ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                    : "bg-muted text-muted-foreground"
              )}
            >
              <FileText className="h-3 w-3" />
              Intel {currentIntelPercent.toFixed(0)}%
            </Badge>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="font-medium">Current Intelligence Verified</p>
            <p className="text-xs text-muted-foreground">Percentage of debtor information verified through investigation. Shows how much of what we know is confirmed accurate.</p>
          </TooltipContent>
        </Tooltip>

        {/* Evidence Photos */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge 
              variant="secondary" 
              className={cn(
                "gap-1.5 cursor-help",
                photoCount > 0 
                  ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                  : "bg-muted text-muted-foreground"
              )}
            >
              <Camera className="h-3 w-3" />
              {photoCount} photos
            </Badge>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="font-medium">Evidence Photos</p>
            <p className="text-xs text-muted-foreground">Photos uploaded by creditor (debtor photos, vehicles, property, documents). Used for AI analysis and identification.</p>
          </TooltipContent>
        </Tooltip>

        <div className="h-4 w-px bg-border mx-1" />

        {/* County Status */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge 
              variant="secondary" 
              className={cn(
                "gap-1.5 cursor-help",
                hasCounty 
                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                  : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
              )}
            >
              {hasCounty ? <CheckCircle2 className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
              <MapPin className="h-3 w-3" />
              County
            </Badge>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="font-medium">Judgment County</p>
            <p className="text-xs text-muted-foreground">
              {hasCounty 
                ? "County set - Court, Sheriff, and Clerk lookups are now enabled." 
                : "CRITICAL for enforcement. Must be set to enable Court, Sheriff, and Clerk lookups. Click Judgment panel to set."}
            </p>
          </TooltipContent>
        </Tooltip>

        {/* Rolodex Status: Court */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge 
              variant="secondary" 
              className={cn(
                "gap-1 cursor-help",
                hasCourtLookup 
                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {hasCourtLookup ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3 opacity-50" />}
              <Building className="h-3 w-3" />
            </Badge>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="font-medium">Court Lookup</p>
            <p className="text-xs text-muted-foreground">
              {hasCourtLookup 
                ? "✓ Court contact information saved to Rolodex." 
                : "Contact information for the court where judgment was filed. Required for filing garnishments."}
            </p>
          </TooltipContent>
        </Tooltip>

        {/* Rolodex Status: Sheriff */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge 
              variant="secondary" 
              className={cn(
                "gap-1 cursor-help",
                hasSheriffLookup 
                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {hasSheriffLookup ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3 opacity-50" />}
              <Shield className="h-3 w-3" />
            </Badge>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="font-medium">Sheriff Lookup</p>
            <p className="text-xs text-muted-foreground">
              {hasSheriffLookup 
                ? "✓ Sheriff contact information saved to Rolodex." 
                : "Contact information for serving levies and writs. Required for enforcement actions."}
            </p>
          </TooltipContent>
        </Tooltip>

        {/* Rolodex Status: Clerk */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge 
              variant="secondary" 
              className={cn(
                "gap-1 cursor-help",
                hasClerkLookup 
                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {hasClerkLookup ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3 opacity-50" />}
              <BookOpen className="h-3 w-3" />
            </Badge>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="font-medium">Clerk of Courts Lookup</p>
            <p className="text-xs text-muted-foreground">
              {hasClerkLookup 
                ? "✓ Clerk contact information saved to Rolodex." 
                : "Filing contact for recording liens and obtaining certified copies."}
            </p>
          </TooltipContent>
        </Tooltip>

        <div className="h-4 w-px bg-border mx-1" />

        {/* Conflict Badge - ALWAYS VISIBLE & CLICKABLE */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge 
              variant={conflictCount > 0 ? "destructive" : "secondary"}
              className={cn(
                "gap-1.5 cursor-pointer",
                conflictCount > 0 
                  ? "hover:bg-red-600" 
                  : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50"
              )}
              onClick={onConflictClick}
            >
              {conflictCount > 0 ? (
                <>
                  <Users className="h-3 w-3" />
                  {conflictCount} Conflict{conflictCount !== 1 ? 's' : ''}
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3 w-3" />
                  No Conflicts
                </>
              )}
            </Badge>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="font-medium">Cross-Client Conflict Status</p>
            <p className="text-xs text-muted-foreground">
              {conflictCount > 0 
                ? "This debtor appears in cases from multiple clients. Click to view conflict details and manage enforcement queue." 
                : "No conflicts detected. Click to view conflict status."}
            </p>
          </TooltipContent>
        </Tooltip>

        {/* Pending Supplements Badge - ALWAYS VISIBLE */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge 
              className={cn(
                "gap-1.5",
                pendingSupplementCount > 0 
                  ? "cursor-pointer bg-blue-500 hover:bg-blue-600 text-white" 
                  : "cursor-help bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
              )}
              onClick={pendingSupplementCount > 0 ? onSupplementClick : onSupplementClick}
            >
              {pendingSupplementCount > 0 ? (
                <>
                  <MessageSquare className="h-3 w-3" />
                  {pendingSupplementCount} Pending
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3 w-3" />
                  No Updates
                </>
              )}
            </Badge>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="font-medium">Creditor Updates</p>
            <p className="text-xs text-muted-foreground">
              {pendingSupplementCount > 0 
                ? "Client has submitted new information for review. Click to approve/reject updates." 
                : "All creditor submissions have been reviewed. Click to view history."}
            </p>
          </TooltipContent>
        </Tooltip>

        {/* Queue Position Badge (shows when there's a conflict and this case is queued) */}
        {conflictCount > 0 && queuePosition && queuePosition > 0 && !hasPrecedence && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge 
                className="gap-1.5 cursor-help bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
              >
                <Clock className="h-3 w-3" />
                Queue #{queuePosition}
              </Badge>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              <p className="font-medium">Enforcement Queue Position</p>
              <p className="text-xs text-muted-foreground">Another client's enforcement is active. This case is position #{queuePosition} in line. Enforcement will proceed when prior case completes.</p>
            </TooltipContent>
          </Tooltip>
        )}

        {/* Precedence Badge (shows when this case has priority) */}
        {conflictCount > 0 && hasPrecedence && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge 
                className="gap-1.5 cursor-help bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
              >
                <Trophy className="h-3 w-3" />
                Precedence
              </Badge>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              <p className="font-medium">Enforcement Priority</p>
              <p className="text-xs text-muted-foreground">This case was filed first and has enforcement priority over other clients' cases against this debtor.</p>
            </TooltipContent>
          </Tooltip>
        )}
      </TooltipProvider>
    </div>
  );
}
