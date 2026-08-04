import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

/**
 * Hook to auto-trigger photo analysis when a case becomes active
 * This monitors case status changes and triggers analysis for pending photos
 */
export function useAutoPhotoAnalysis(caseId: string | undefined, caseStatus: string | undefined) {
  useEffect(() => {
    if (!caseId || caseStatus !== "active") return;

    const triggerPendingAnalysis = async () => {
      try {
        // Find photos that haven't been analyzed yet
        const { data: pendingPhotos, error } = await supabase
          .from("documents")
          .select("id, file_path")
          .eq("case_id", caseId)
          .in("mime_type", ["image/jpeg", "image/png", "image/webp"])
          .or("analysis_status.is.null,analysis_status.eq.pending")
          .limit(5); // Limit to avoid overwhelming the system

        if (error || !pendingPhotos?.length) return;

        // Mark photos as analyzing
        const photoIds = pendingPhotos.map(p => p.id);
        await supabase
          .from("documents")
          .update({ analysis_status: "analyzing" })
          .in("id", photoIds);

        // Trigger analysis for each photo
        for (const photo of pendingPhotos) {
          try {
            // Get signed URL
            const { data: urlData } = await supabase.storage
              .from("documents")
              .createSignedUrl(photo.file_path, 3600);

            if (!urlData?.signedUrl) continue;

            // Call analysis function
            await supabase.functions.invoke("osint-photo-analysis", {
              body: { case_id: caseId, image_url: urlData.signedUrl }
            });

            // Mark as completed
            await supabase
              .from("documents")
              .update({ analysis_status: "completed" })
              .eq("id", photo.id);

          } catch (photoError) {
            console.error(`Failed to analyze photo ${photo.id}:`, photoError);
            await supabase
              .from("documents")
              .update({ analysis_status: "failed" })
              .eq("id", photo.id);
          }
        }

        if (pendingPhotos.length > 0) {
          toast.success(`Auto-analyzed ${pendingPhotos.length} photos. Check Intelligence tab for leads.`);
        }
      } catch (err) {
        console.error("Auto photo analysis error:", err);
      }
    };

    // Run once when case becomes active
    triggerPendingAnalysis();
  }, [caseId, caseStatus]);
}
