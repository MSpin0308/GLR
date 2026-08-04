import { useState, useEffect } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { AlertTriangle, ChevronDown, ChevronUp, FileText, Download, History, User, Calendar, MessageSquare } from "lucide-react";
import { toast } from "sonner";

interface ResubmissionRecord {
  id: string;
  submitted_at: string;
  new_info_summary: string | null;
  notes: string | null;
  review_outcome: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  document_ids: string[] | null;
  submitter?: {
    full_name: string | null;
    email: string | null;
  };
  documents?: {
    id: string;
    file_name: string;
    file_path: string;
  }[];
}

interface PreviouslyRejectedBannerProps {
  caseId: string;
  wasPreviouslyRejected?: boolean;
  previousRejectionCategory?: string | null;
  previousRejectionNotes?: string | null;
  previousRejectionDate?: string | null;
  className?: string;
}

const getRejectionCategoryLabel = (category: string | null | undefined) => {
  switch (category) {
    case "insufficient_info":
      return { label: "Insufficient Info", color: "border-amber-500 text-amber-600 bg-amber-500/10" };
    case "out_of_jurisdiction":
      return { label: "Out of Jurisdiction", color: "border-blue-500 text-blue-600 bg-blue-500/10" };
    case "low_value":
      return { label: "Low Value", color: "border-slate-500 text-slate-600 bg-slate-500/10" };
    case "debtor_deceased":
      return { label: "Debtor Deceased", color: "border-purple-500 text-purple-600 bg-purple-500/10" };
    case "bankruptcy":
      return { label: "Bankruptcy", color: "border-red-500 text-red-600 bg-red-500/10" };
    case "statute_limitations":
      return { label: "Statute Expired", color: "border-orange-500 text-orange-600 bg-orange-500/10" };
    case "unenforceable":
      return { label: "Unenforceable", color: "border-pink-500 text-pink-600 bg-pink-500/10" };
    case "duplicate":
      return { label: "Duplicate", color: "border-cyan-500 text-cyan-600 bg-cyan-500/10" };
    default:
      return { label: category || "Rejected", color: "border-muted-foreground text-muted-foreground" };
  }
};

export function PreviouslyRejectedBanner({
  caseId,
  wasPreviouslyRejected,
  previousRejectionCategory,
  previousRejectionNotes,
  previousRejectionDate,
  className = "",
}: PreviouslyRejectedBannerProps) {
  const [resubmissions, setResubmissions] = useState<ResubmissionRecord[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (caseId) {
      fetchResubmissions();
    }
  }, [caseId]);

  const fetchResubmissions = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("case_resubmissions")
        .select("*")
        .eq("case_id", caseId)
        .order("submitted_at", { ascending: false });

      if (error) throw error;

      // Fetch submitter profiles and documents for each resubmission
      const enrichedResubmissions = await Promise.all(
        (data || []).map(async (resubmission) => {
          let submitter = null;
          if (resubmission.submitted_by) {
            const { data: profileData } = await supabase
              .from("profiles")
              .select("full_name, email")
              .eq("id", resubmission.submitted_by)
              .single();
            submitter = profileData;
          }

          let documents: { id: string; file_name: string; file_path: string }[] = [];
          if (resubmission.document_ids && resubmission.document_ids.length > 0) {
            const { data: docsData } = await supabase
              .from("documents")
              .select("id, file_name, file_path")
              .in("id", resubmission.document_ids);
            documents = docsData || [];
          }

          return {
            ...resubmission,
            submitter,
            documents,
          };
        })
      );

      setResubmissions(enrichedResubmissions);
    } catch (error) {
      console.error("Error fetching resubmissions:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadDocument = async (filePath: string, fileName: string) => {
    try {
      const { data, error } = await supabase.storage.from("documents").download(filePath);
      if (error) throw error;

      const url = window.URL.createObjectURL(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success("Document downloaded");
    } catch (error) {
      console.error("Error downloading:", error);
      toast.error("Failed to download document");
    }
  };

  // Don't show if not previously rejected and no resubmissions
  if (!wasPreviouslyRejected && resubmissions.length === 0) {
    return null;
  }

  const categoryInfo = getRejectionCategoryLabel(previousRejectionCategory);

  return (
    <Alert className={`border-amber-500 bg-amber-500/10 ${className}`}>
      <AlertTriangle className="h-5 w-5 text-amber-500" />
      <AlertTitle className="text-amber-700 dark:text-amber-300 font-semibold flex items-center gap-2">
        <span>Previously Rejected Case</span>
        {previousRejectionCategory && (
          <Badge variant="outline" className={categoryInfo.color}>
            {categoryInfo.label}
          </Badge>
        )}
      </AlertTitle>
      <AlertDescription className="mt-2 space-y-3">
        {/* Previous rejection details */}
        <div className="space-y-2 text-sm">
          {previousRejectionDate && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>
                Rejected on {format(new Date(previousRejectionDate), "MMM d, yyyy 'at' h:mm a")}
              </span>
            </div>
          )}
          {previousRejectionNotes && (
            <div className="bg-amber-500/5 border border-amber-500/20 rounded-md p-3 mt-2">
              <p className="font-medium text-amber-700 dark:text-amber-300 mb-1">Rejection Notes:</p>
              <p className="text-foreground whitespace-pre-wrap">{previousRejectionNotes}</p>
            </div>
          )}
        </div>

        {/* Resubmission history */}
        {resubmissions.length > 0 && (
          <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="w-full justify-between mt-2 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10">
                <span className="flex items-center gap-2">
                  <History className="h-4 w-4" />
                  View Resubmission History ({resubmissions.length})
                </span>
                {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-3 space-y-3">
              {resubmissions.map((resubmission, index) => (
                <Card key={resubmission.id} className="border-amber-500/30 bg-background">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Badge
                          variant={resubmission.review_outcome === "approved" ? "default" : resubmission.review_outcome === "rejected" ? "destructive" : "secondary"}
                          className="text-xs"
                        >
                          {resubmission.review_outcome
                            ? resubmission.review_outcome.charAt(0).toUpperCase() + resubmission.review_outcome.slice(1)
                            : "Pending Review"}
                        </Badge>
                        <span className="text-muted-foreground font-normal">
                          Resubmission #{resubmissions.length - index}
                        </span>
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(resubmission.submitted_at), "MMM d, yyyy")}
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm space-y-2">
                    {/* Submitter info */}
                    {resubmission.submitter && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <User className="h-3 w-3" />
                        <span>Submitted by {resubmission.submitter.full_name || resubmission.submitter.email}</span>
                      </div>
                    )}

                    {/* New info summary */}
                    {resubmission.new_info_summary && (
                      <div className="bg-muted/50 rounded-md p-2">
                        <p className="font-medium text-xs text-muted-foreground mb-1">New Information Provided:</p>
                        <p className="text-foreground">{resubmission.new_info_summary}</p>
                      </div>
                    )}

                    {/* Notes */}
                    {resubmission.notes && (
                      <div className="flex items-start gap-2">
                        <MessageSquare className="h-3 w-3 mt-0.5 text-muted-foreground" />
                        <p className="text-muted-foreground">{resubmission.notes}</p>
                      </div>
                    )}

                    {/* Documents */}
                    {resubmission.documents && resubmission.documents.length > 0 && (
                      <div className="space-y-1">
                        <p className="font-medium text-xs text-muted-foreground">Uploaded Documents:</p>
                        <div className="flex flex-wrap gap-2">
                          {resubmission.documents.map((doc) => (
                            <Button
                              key={doc.id}
                              variant="outline"
                              size="sm"
                              className="text-xs h-7"
                              onClick={() => handleDownloadDocument(doc.file_path, doc.file_name)}
                            >
                              <FileText className="h-3 w-3 mr-1" />
                              {doc.file_name}
                              <Download className="h-3 w-3 ml-1" />
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </CollapsibleContent>
          </Collapsible>
        )}
      </AlertDescription>
    </Alert>
  );
}
