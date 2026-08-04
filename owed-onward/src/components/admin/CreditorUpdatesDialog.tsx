import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { SupplementReviewDialog } from "./SupplementReviewDialog";
import { 
  MessageSquare, 
  MapPin, 
  Phone, 
  Briefcase, 
  Package,
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  Inbox
} from "lucide-react";
import { format } from "date-fns";

interface Supplement {
  id: string;
  supplement_type: string;
  title: string;
  description: string | null;
  data: Record<string, any> | null;
  status: string;
  submitted_at: string;
}

interface CreditorUpdatesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseId: string;
  onUpdatesReviewed: () => void;
}

const typeConfig: Record<string, { icon: React.ElementType; label: string; color: string }> = {
  address_change: { icon: MapPin, label: "Address", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  contact_update: { icon: Phone, label: "Contact", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  employment_info: { icon: Briefcase, label: "Employment", color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400" },
  new_asset_info: { icon: Package, label: "Asset", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  general_update: { icon: FileText, label: "General", color: "bg-muted text-muted-foreground" },
};

export function CreditorUpdatesDialog({
  open,
  onOpenChange,
  caseId,
  onUpdatesReviewed,
}: CreditorUpdatesDialogProps) {
  const queryClient = useQueryClient();
  const [selectedSupplement, setSelectedSupplement] = useState<Supplement | null>(null);
  const [reviewAction, setReviewAction] = useState<"approve" | "reject" | null>(null);

  const { data: supplements, isLoading } = useQuery({
    queryKey: ["case-supplements-dialog", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("case_supplements")
        .select("*")
        .eq("case_id", caseId)
        .eq("status", "pending")
        .order("submitted_at", { ascending: false });
      if (error) throw error;
      return (data || []) as Supplement[];
    },
    enabled: open && !!caseId,
  });

  const handleReviewComplete = () => {
    setSelectedSupplement(null);
    setReviewAction(null);
    queryClient.invalidateQueries({ queryKey: ["case-supplements-dialog", caseId] });
    onUpdatesReviewed();
  };

  const openReview = (supplement: Supplement, action: "approve" | "reject") => {
    setSelectedSupplement(supplement);
    setReviewAction(action);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg max-h-[85vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-blue-500" />
              Creditor Updates
            </DialogTitle>
            <DialogDescription>
              Review and approve updates submitted by the creditor.
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="max-h-[60vh] pr-4">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <p className="text-muted-foreground">Loading updates...</p>
              </div>
            ) : supplements && supplements.length > 0 ? (
              <div className="space-y-3">
                {supplements.map((supplement) => {
                  const config = typeConfig[supplement.supplement_type] || typeConfig.general_update;
                  const Icon = config.icon;

                  return (
                    <Card key={supplement.id}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <Badge className={config.color}>
                                <Icon className="h-3 w-3 mr-1" />
                                {config.label}
                              </Badge>
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {format(new Date(supplement.submitted_at), "MMM d, h:mm a")}
                              </span>
                            </div>
                            <p className="font-medium text-sm truncate">{supplement.title}</p>
                            {supplement.description && (
                              <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                                {supplement.description}
                              </p>
                            )}
                            {supplement.data && Object.keys(supplement.data).length > 0 && (
                              <div className="mt-2 p-2 bg-muted/50 rounded text-xs space-y-0.5">
                                {Object.entries(supplement.data).slice(0, 3).map(([key, value]) => (
                                  <p key={key} className="truncate">
                                    <span className="text-muted-foreground capitalize">
                                      {key.replace(/_/g, " ")}:
                                    </span>{" "}
                                    {String(value)}
                                  </p>
                                ))}
                                {Object.keys(supplement.data).length > 3 && (
                                  <p className="text-muted-foreground">
                                    +{Object.keys(supplement.data).length - 3} more fields
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                          <div className="flex flex-col gap-1 shrink-0">
                            <Button 
                              size="sm" 
                              variant="default"
                              className="h-7 text-xs"
                              onClick={() => openReview(supplement, "approve")}
                            >
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Approve
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline"
                              className="h-7 text-xs text-destructive hover:text-destructive"
                              onClick={() => openReview(supplement, "reject")}
                            >
                              <XCircle className="h-3 w-3 mr-1" />
                              Reject
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 mb-3">
                  <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-400" />
                </div>
                <p className="font-medium text-green-700 dark:text-green-400">All caught up!</p>
                <p className="text-sm">No pending updates from creditor. All submissions have been reviewed.</p>
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Review Dialog */}
      {selectedSupplement && reviewAction && (
        <SupplementReviewDialog
          open={!!selectedSupplement}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedSupplement(null);
              setReviewAction(null);
            }
          }}
          supplement={selectedSupplement}
          caseId={caseId}
          action={reviewAction}
          onComplete={handleReviewComplete}
        />
      )}
    </>
  );
}