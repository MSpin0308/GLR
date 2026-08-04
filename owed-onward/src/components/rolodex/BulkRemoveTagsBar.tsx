import * as React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { TagMultiSelect } from "@/components/rolodex/TagMultiSelect";

export function BulkRemoveTagsBar({
  organizationIds,
  onDone,
}: {
  organizationIds: string[];
  onDone?: () => void;
}) {
  const [removeTags, setRemoveTags] = React.useState<string[]>([]);
  const [running, setRunning] = React.useState(false);

  async function fetchTagIds(labels: string[]): Promise<string[]> {
    if (!labels.length) return [];
    const { data, error } = await supabase
      .from("rolodex_tags")
      .select("id,label")
      .in("label", labels);
    if (error) throw error;
    const found = (data ?? []).map((r) => r.id as string);
    const missing = labels.filter((l) => !(data ?? []).some((r) => r.label === l));
    if (missing.length) {
      toast.message(`Skipping unknown tags: ${missing.join(", ")}`);
    }
    return found;
  }

  async function remove() {
    if (!organizationIds.length) {
      toast.message("No rows to process based on current filters.");
      return;
    }
    if (!removeTags.length) {
      toast.message("Select at least one tag to remove.");
      return;
    }

    setRunning(true);
    try {
      const tagIds = await fetchTagIds(removeTags);
      if (!tagIds.length) {
        toast.message("No matching tags to remove.");
        setRunning(false);
        return;
      }

      // Delete links in chunks
      const chunkSize = 300;
      let totalDeleted = 0;

      for (let i = 0; i < organizationIds.length; i += chunkSize) {
        const chunk = organizationIds.slice(i, i + chunkSize);
        const { error } = await supabase
          .from("rolodex_tag_links")
          .delete()
          .eq("owner_type", "organization")
          .in("owner_id", chunk)
          .in("tag_id", tagIds);
        if (error) throw error;
        totalDeleted += chunk.length;
      }

      toast.success(`Removed ${removeTags.length} tag(s) from ${organizationIds.length} org(s).`);
      setRemoveTags([]);
      onDone?.();
    } catch (e: any) {
      toast.error(e.message || "Failed to remove tags.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="border rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="font-medium">Bulk Remove Tags</div>
        <div className="text-sm text-muted-foreground">
          {organizationIds.length} org(s) in current filter
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <TagMultiSelect value={removeTags} onChange={setRemoveTags} />
        <div className="flex items-end justify-end">
          <Button onClick={remove} disabled={running || !removeTags.length} variant="destructive">
            {running && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Remove from Filtered
          </Button>
        </div>
      </div>

      {!!removeTags.length && (
        <div className="flex flex-wrap gap-2">
          {removeTags.map((t) => (
            <Badge key={t} variant="outline" className="text-[11px]">
              {t}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
