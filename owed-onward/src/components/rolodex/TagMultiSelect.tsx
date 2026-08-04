import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Loader2, Filter } from "lucide-react";

type TagRow = { id: string; label: string };

async function fetchAllTags(): Promise<TagRow[]> {
  const { data, error } = await supabase
    .from("rolodex_tags")
    .select("id,label")
    .order("label", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export function TagMultiSelect({
  value,
  onChange,
}: {
  value: string[];
  onChange: (labels: string[]) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");

  const { data: tags, isLoading, error } = useQuery({
    queryKey: ["rolodex-all-tags"],
    queryFn: fetchAllTags,
  });

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!tags) return [];
    if (!q) return tags;
    return tags.filter((t) => t.label.toLowerCase().includes(q));
  }, [tags, query]);

  const toggleLabel = (lbl: string) => {
    const set = new Set(value);
    if (set.has(lbl)) set.delete(lbl);
    else set.add(lbl);
    onChange(Array.from(set));
  };

  return (
    <div className="w-full">
      <div className="flex items-center justify-between">
        <Label>Tags</Label>
        {value.length > 0 && (
          <Button variant="outline" size="sm" onClick={() => onChange([])}>
            Clear
          </Button>
        )}
      </div>

      <div className="mt-2 mb-2 flex flex-wrap gap-2">
        {value.length ? (
          value.map((lbl) => (
            <Badge key={lbl} variant="outline" className="text-[11px]">
              {lbl}
            </Badge>
          ))
        ) : (
          <span className="text-sm text-muted-foreground">No tags selected.</span>
        )}
      </div>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" type="button" className="w-full justify-start">
            <Filter className="h-4 w-4 mr-2" />
            {value.length ? `${value.length} selected` : "Browse & select tags"}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          side="bottom"
          align="start"
          className="w-[360px] p-2"
        >
          <div className="p-1">
            <Input
              placeholder="Search tags…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="max-h-64 overflow-auto px-1 py-1">
            {isLoading && (
              <div className="flex items-center justify-center py-8 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Loading tags…
              </div>
            )}

            {error && (
              <div className="text-destructive text-sm py-4">Failed to load tags.</div>
            )}

            {!isLoading && !error && filtered.length === 0 && (
              <div className="text-sm text-muted-foreground py-6 text-center">No matches.</div>
            )}

            {!isLoading &&
              !error &&
              filtered.map((t) => {
                const checked = value.includes(t.label);
                return (
                  <label
                    key={t.id}
                    className="flex items-center justify-between gap-2 px-2 py-2 rounded-md hover:bg-accent cursor-pointer"
                    onClick={() => toggleLabel(t.label)}
                  >
                    <div className="flex items-center gap-2">
                      <Checkbox checked={checked} onCheckedChange={() => toggleLabel(t.label)} />
                      <span className="text-sm">{t.label}</span>
                    </div>
                  </label>
                );
              })}
          </div>

          <div className="p-2 flex justify-end">
            <Button onClick={() => setOpen(false)}>Done</Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
