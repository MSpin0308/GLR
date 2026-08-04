import * as React from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

type MethodType = "address" | "phone" | "email" | "fax" | "portal";

export function BulkMarkVerifiedBar({
  organizationIds,
  defaultVerificationSource = "Bulk verify",
  onDone,
}: {
  organizationIds: string[];
  defaultVerificationSource?: string;
  onDone?: () => void;
}) {
  const [running, setRunning] = React.useState(false);
  const [methodType, setMethodType] = React.useState<MethodType>("phone");
  const [primaryOnly, setPrimaryOnly] = React.useState(true);
  const [staleOnly, setStaleOnly] = React.useState(true);

  async function run() {
    if (!organizationIds.length) {
      toast.message("No organizations match current filters.");
      return;
    }

    setRunning(true);
    try {
      // Build a filter for contact methods
      let q = supabase
        .from("rolodex_contact_methods")
        .select("id,last_verified_at,is_primary")
        .in("owner_id", organizationIds)
        .eq("owner_type", "organization")
        .eq("method_type", methodType);

      if (primaryOnly) q = q.eq("is_primary", true);

      const { data: methods, error: selErr } = await q;
      if (selErr) throw selErr;

      const now = new Date().toISOString();
      let targets = methods ?? [];

      if (staleOnly) {
        targets = targets.filter((m) => {
          if (!m.last_verified_at) return true;
          const days = Math.floor((Date.now() - new Date(m.last_verified_at).getTime()) / 86400000);
          return days >= 90;
        });
      }

      if (!targets.length) {
        toast.message("Nothing to update based on chosen options.");
        setRunning(false);
        return;
      }

      // Batch update in chunks
      const chunkSize = 300;
      for (let i = 0; i < targets.length; i += chunkSize) {
        const ids = targets.slice(i, i + chunkSize).map((t) => t.id);
        const { error: updErr } = await supabase
          .from("rolodex_contact_methods")
          .update({ last_verified_at: now, verification_source: defaultVerificationSource })
          .in("id", ids);
        if (updErr) throw updErr;
      }

      toast.success(`Marked ${targets.length} ${methodType}${targets.length !== 1 ? "s" : ""} verified.`);
      onDone?.();
    } catch (e: any) {
      toast.error(e.message || "Bulk verify failed.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="border rounded-lg p-3 space-y-3">
      <div className="flex items-center justify-between">
        <div className="font-medium">Bulk: Mark as Verified</div>
        <div className="text-sm text-muted-foreground">{organizationIds.length} org(s) in scope</div>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <div>
          <Label>Method Type</Label>
          <Select value={methodType} onValueChange={(v) => setMethodType(v as MethodType)}>
            <SelectTrigger><SelectValue placeholder="Choose" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="address">Address</SelectItem>
              <SelectItem value="phone">Phone</SelectItem>
              <SelectItem value="email">Email</SelectItem>
              <SelectItem value="fax">Fax</SelectItem>
              <SelectItem value="portal">Portal</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Checkbox checked={primaryOnly} onCheckedChange={(v) => setPrimaryOnly(!!v)} id="primary-only" />
          <Label htmlFor="primary-only" className="cursor-pointer">Primary only</Label>
        </div>

        <div className="flex items-center gap-2">
          <Checkbox checked={staleOnly} onCheckedChange={(v) => setStaleOnly(!!v)} id="stale-only" />
          <Label htmlFor="stale-only" className="cursor-pointer">Stale/Unverified only</Label>
        </div>

        <div className="flex items-end justify-end">
          <Button onClick={run} disabled={running}>
            {running && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Mark Verified
          </Button>
        </div>
      </div>
    </div>
  );
}
