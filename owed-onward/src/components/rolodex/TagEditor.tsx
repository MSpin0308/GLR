import * as React from "react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export function TagEditor({ organizationId, initialTags }: { organizationId: string; initialTags: string[] }) {
  const [tags, setTags] = React.useState<string[]>(initialTags);
  const [newTag, setNewTag] = React.useState("");

  async function addTag() {
    const label = newTag.trim();
    if (!label) return;

    // Upsert tag
    const { data: tag, error: tagErr } = await supabase
      .from("rolodex_tags")
      .upsert({ label }, { onConflict: "label" })
      .select()
      .single();
    if (tagErr) return toast.error(tagErr.message);

    // Link to org
    const { error: linkErr } = await supabase.from("rolodex_tag_links").insert({
      tag_id: tag.id,
      owner_type: "organization",
      owner_id: organizationId,
    });
    if (linkErr) return toast.error(linkErr.message);

    setTags((prev) => Array.from(new Set([...prev, label])));
    setNewTag("");
    toast.success("Tag added.");
  }

  async function removeTag(label: string) {
    // Find tag id
    const { data: tag, error: findErr } = await supabase
      .from("rolodex_tags")
      .select("id")
      .eq("label", label)
      .single();
    if (findErr || !tag) return toast.error(findErr?.message || "Tag not found.");

    const { error: delErr } = await supabase
      .from("rolodex_tag_links")
      .delete()
      .eq("owner_type", "organization")
      .eq("owner_id", organizationId)
      .eq("tag_id", tag.id);
    if (delErr) return toast.error(delErr.message);

    setTags((prev) => prev.filter((t) => t !== label));
    toast.success("Tag removed.");
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {tags.length ? (
          tags.map((t) => (
            <Badge key={t} variant="outline" className="flex items-center gap-2">
              {t}
              <button
                className="text-xs text-muted-foreground hover:text-foreground"
                onClick={() => removeTag(t)}
                aria-label={`Remove ${t}`}
              >
                ×
              </button>
            </Badge>
          ))
        ) : (
          <div className="text-sm text-muted-foreground">No tags yet.</div>
        )}
      </div>

      <div className="flex gap-2">
        <Input
          value={newTag}
          onChange={(e) => setNewTag(e.target.value)}
          placeholder="Add tag (e.g., requires cover sheet)"
        />
        <Button onClick={addTag}>Add</Button>
      </div>
    </div>
  );
}
