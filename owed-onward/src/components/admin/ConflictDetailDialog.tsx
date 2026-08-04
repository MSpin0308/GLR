import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { 
  AlertTriangle, 
  Trophy, 
  Clock, 
  Bell, 
  CheckCircle, 
  ArrowRight,
  Calendar,
  DollarSign,
  Building,
  User
} from "lucide-react";
import { format } from "date-fns";

interface ConflictCase {
  id: string;
  case_number: string;
  organization_name: string;
  judgment_amount: number;
  submitted_at: string;
  status: string;
}

interface ConflictDetail {
  id: string;
  debtor_name: string;
  debtor_master_id: string;
  current_case: ConflictCase;
  conflicting_cases: ConflictCase[];
  precedence_case_id?: string;
  queue_position?: number;
  active_enforcement_type?: string;
  enforcement_started_at?: string;
  estimated_completion?: string;
  client1_notified_at?: string;
  client2_notified_at?: string;
  conflict_status: string;
}

interface ConflictDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conflict: ConflictDetail | null;
  onConflictUpdated: () => void;
}

export function ConflictDetailDialog({
  open,
  onOpenChange,
  conflict,
  onConflictUpdated,
}: ConflictDetailDialogProps) {
  const [notifying, setNotifying] = useState<string | null>(null);
  const [resolving, setResolving] = useState(false);

  // Show empty state when no conflict data
  if (!conflict) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-600 dark:text-green-400">
              <CheckCircle className="h-5 w-5" />
              No Cross-Client Conflicts
            </DialogTitle>
            <DialogDescription>
              This debtor does not appear in any other client's cases.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-6 text-center">
            <div className="mx-auto w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <p className="text-muted-foreground text-sm">
              Enforcement can proceed without coordination with other clients. 
              No queue position or precedence concerns apply.
            </p>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  // Determine which case has precedence (earliest submission)
  const allCases = [conflict.current_case, ...conflict.conflicting_cases];
  const sortedCases = [...allCases].sort((a, b) => 
    new Date(a.submitted_at).getTime() - new Date(b.submitted_at).getTime()
  );
  const precedenceCase = sortedCases[0];
  const queuedCases = sortedCases.slice(1);

  const handleNotifyClient = async (caseData: ConflictCase, isPrecedence: boolean) => {
    setNotifying(caseData.id);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Log the notification activity
      await supabase.from("case_activities").insert({
        case_id: caseData.id,
        activity_type: "ClientNotified",
        description: isPrecedence 
          ? `Client notified: Debtor has additional judgment(s) from other clients. Your enforcement continues uninterrupted.`
          : `Client notified: Debtor is under active enforcement by another client. Case queued at position ${queuedCases.findIndex(c => c.id === caseData.id) + 1}.`,
        performed_by: user.id,
        internal_only: false,
      });

      // Update conflict record with notification timestamp
      if (conflict.id) {
        const updateField = isPrecedence ? 'client1_notified_at' : 'client2_notified_at';
        await supabase
          .from("debtor_conflicts")
          .update({ [updateField]: new Date().toISOString() })
          .eq("id", conflict.id);
      }

      toast.success(`${caseData.organization_name} notified about conflict`);
      // Don't close dialog - allow user to notify multiple clients
    } catch (error: any) {
      console.error("Error notifying client:", error);
      toast.error("Failed to notify client");
    } finally {
      setNotifying(null);
    }
  };

  const handleResolve = async () => {
    setResolving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      await supabase
        .from("debtor_conflicts")
        .update({ 
          status: "resolved",
          updated_at: new Date().toISOString()
        })
        .eq("id", conflict.id);

      // Log activity on all involved cases
      for (const c of allCases) {
        await supabase.from("case_activities").insert({
          case_id: c.id,
          activity_type: "ConflictResolved",
          description: `Cross-client conflict resolved. Debtor: ${conflict.debtor_name}`,
          performed_by: user.id,
          internal_only: true,
        });
      }

      toast.success("Conflict resolved");
      onConflictUpdated();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error resolving conflict:", error);
      toast.error("Failed to resolve conflict");
    } finally {
      setResolving(false);
    }
  };

  const formatCurrency = (amount: number) => 
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            Cross-Client Conflict Detected
          </DialogTitle>
          <DialogDescription>
            This debtor has active cases with multiple clients. Only one enforcement can be active at a time.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Debtor Info */}
          <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
            <User className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="font-medium">{conflict.debtor_name}</p>
              <p className="text-xs text-muted-foreground">
                Master ID: {conflict.debtor_master_id?.slice(0, 8)}...
              </p>
            </div>
          </div>

          <Separator />

          {/* Precedence Case */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Trophy className="h-4 w-4 text-amber-500" />
              <span className="font-medium text-sm">Precedence (First Filed)</span>
            </div>
            <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/20">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Building className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{precedenceCase.organization_name}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">Case #{precedenceCase.case_number}</p>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="flex items-center gap-1">
                        <DollarSign className="h-3 w-3" />
                        {formatCurrency(precedenceCase.judgment_amount)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {format(new Date(precedenceCase.submitted_at), "MMM d, yyyy")}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                      {precedenceCase.status.replace(/_/g, " ")}
                    </Badge>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleNotifyClient(precedenceCase, true)}
                      disabled={notifying === precedenceCase.id}
                    >
                      <Bell className="h-3 w-3 mr-1" />
                      {notifying === precedenceCase.id ? "Notifying..." : "Notify Client"}
                    </Button>
                  </div>
                </div>
                {conflict.active_enforcement_type && (
                  <div className="mt-3 pt-3 border-t border-amber-200 dark:border-amber-800">
                    <div className="flex items-center gap-2 text-sm">
                      <AlertTriangle className="h-3 w-3 text-amber-600" />
                      <span>Active: {conflict.active_enforcement_type.replace(/_/g, " ")}</span>
                      {conflict.estimated_completion && (
                        <span className="text-muted-foreground">
                          (Est. completion: {format(new Date(conflict.estimated_completion), "MMM d, yyyy")})
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Queued Cases */}
          {queuedCases.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Clock className="h-4 w-4 text-blue-500" />
                <span className="font-medium text-sm">Queued ({queuedCases.length})</span>
              </div>
              <div className="space-y-2">
                {queuedCases.map((queuedCase, index) => (
                  <Card key={queuedCase.id} className="border-blue-200 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/20">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="text-xs">#{index + 1}</Badge>
                            <Building className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{queuedCase.organization_name}</span>
                          </div>
                          <p className="text-sm text-muted-foreground">Case #{queuedCase.case_number}</p>
                          <div className="flex items-center gap-4 text-sm">
                            <span className="flex items-center gap-1">
                              <DollarSign className="h-3 w-3" />
                              {formatCurrency(queuedCase.judgment_amount)}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {format(new Date(queuedCase.submitted_at), "MMM d, yyyy")}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <Badge variant="secondary">
                            {queuedCase.status.replace(/_/g, " ")}
                          </Badge>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleNotifyClient(queuedCase, false)}
                            disabled={notifying === queuedCase.id}
                          >
                            <Bell className="h-3 w-3 mr-1" />
                            {notifying === queuedCase.id ? "Notifying..." : "Notify Client"}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Current Case Indicator */}
          <div className="p-3 bg-muted/30 rounded-lg text-sm">
            <p className="text-muted-foreground">
              <strong>This case:</strong>{" "}
              {conflict.current_case.id === precedenceCase.id ? (
                <span className="text-amber-600 dark:text-amber-400">Has precedence - enforcement can proceed</span>
              ) : (
                <span className="text-blue-600 dark:text-blue-400">
                  Queued at position #{queuedCases.findIndex(c => c.id === conflict.current_case.id) + 1} - waiting for prior enforcement to complete
                </span>
              )}
            </p>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          {conflict.current_case.id === precedenceCase.id && (
            <Button 
              variant="default" 
              onClick={handleResolve}
              disabled={resolving}
            >
              <CheckCircle className="h-4 w-4 mr-1" />
              {resolving ? "Resolving..." : "Mark Resolved"}
            </Button>
          )}
          {conflict.current_case.id !== precedenceCase.id && (
            <Button 
              variant="secondary"
              disabled
            >
              <ArrowRight className="h-4 w-4 mr-1" />
              Proceed to Next (After Completion)
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}