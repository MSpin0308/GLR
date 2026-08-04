import * as React from "react";
import { Button } from "@/components/ui/button";
import { Loader2, Play } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export function RunSweepNowButton() {
  const [running, setRunning] = React.useState(false);

  async function run() {
    setRunning(true);
    try {
      const user = (await supabase.auth.getUser()).data.user;
      const { data, error } = await supabase.functions.invoke("weekly-reverification-sweep", {
        method: "POST",
        body: { 
          trigger: "manual",
          createdBy: user?.id ?? null
        },
      });
      if (error) throw error;
      const result = data as any;
      toast.success(
        `Sweep complete: +${result?.stats?.tags_added ?? 0} / -${result?.stats?.tags_removed ?? 0} tags (${result?.stats?.total_orgs ?? 0} orgs)`
      );
    } catch (e: any) {
      toast.error(e.message || "Failed to run sweep.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <Button onClick={run} disabled={running} variant="outline" size="sm">
      {running ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Play className="h-4 w-4 mr-2" />}
      Run Sweep Now
    </Button>
  );
}
