import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useOrganizationRole } from "./useOrganizationRole";

export type ApplicationStatus = "none" | "pending" | "approved" | "rejected" | "withdrawn";

interface RejectionDetails {
  category: string;
  details: string;
  suggestions: string;
  canReapply: boolean;
  rejectionCount: number;
}

interface ApplicationStatusResult {
  status: ApplicationStatus;
  loading: boolean;
  applicationId?: string;
  submittedAt?: string;
  trustScore?: number;
  rejectionDetails?: RejectionDetails;
  refresh: () => Promise<void>;
}

export function useApplicationStatus(): ApplicationStatusResult {
  const { organizationId } = useOrganizationRole();
  const [status, setStatus] = useState<ApplicationStatus>("none");
  const [loading, setLoading] = useState(true);
  const [applicationId, setApplicationId] = useState<string>();
  const [submittedAt, setSubmittedAt] = useState<string>();
  const [trustScore, setTrustScore] = useState<number>();
  const [rejectionDetails, setRejectionDetails] = useState<RejectionDetails>();

  const fetchStatus = async () => {
    if (!organizationId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      // Check if organization is already a partner
      const { data: org } = await supabase
        .from("organizations")
        .select("is_partner")
        .eq("id", organizationId)
        .single();

      if (org?.is_partner) {
        setStatus("approved");
        setLoading(false);
        return;
      }

      // Check for partner application in bulk_case_submissions
      const { data: application } = await supabase
        .from("bulk_case_submissions")
        .select("*")
        .eq("organization_id", organizationId)
        .ilike("notes", "%master agreement%")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!application) {
        setStatus("none");
        setLoading(false);
        return;
      }

      setApplicationId(application.id);
      setSubmittedAt(application.created_at);
      setTrustScore(application.trust_score);

      // Check if withdrawn
      if (application.withdrawn_at) {
        setStatus("withdrawn");
        setLoading(false);
        return;
      }

      // Check status
      if (application.status === "rejected") {
        setStatus("rejected");
        setRejectionDetails({
          category: application.rejection_reason_category || "Not specified",
          details: application.rejection_reason_details || "No details provided",
          suggestions: application.improvement_suggestions || "",
          canReapply: application.can_reapply !== false && (application.rejection_count || 0) < 3,
          rejectionCount: application.rejection_count || 0,
        });
      } else if (application.status === "converted" || application.status === "auto_approved") {
        // This means they were approved but org.is_partner isn't set yet
        setStatus("approved");
      } else {
        // pending_review, new, contacted, etc
        setStatus("pending");
      }

      setLoading(false);
    } catch (error) {
      console.error("Error fetching application status:", error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, [organizationId]);

  return {
    status,
    loading,
    applicationId,
    submittedAt,
    trustScore,
    rejectionDetails,
    refresh: fetchStatus,
  };
}
