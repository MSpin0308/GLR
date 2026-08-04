import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import type { Json } from "@/integrations/supabase/types";

type LogRow = {
  id: string;
  run_started_at: string;
  run_finished_at: string | null;
  duration_ms: number | null;
  added_count: number;
  removed_count: number;
  total_orgs: number;
  trigger_type: "manual" | "cron";
  error_message: string | null;
  state_breakdown: Json;
};

async function fetchLogs(limit = 20): Promise<LogRow[]> {
  const { data, error } = await supabase
    .from("rolodex_sweep_logs")
    .select("*")
    .order("run_started_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as LogRow[];
}

function formatDuration(ms?: number | null) {
  if (!ms && ms !== 0) return "—";
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function RecentSweepHistory() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["rolodex-sweep-logs"],
    queryFn: () => fetchLogs(20),
    refetchInterval: 30000, // Refresh every 30s
  });

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Recent Sweep History</CardTitle>
            <CardDescription>Last 20 reverification sweeps with outcomes</CardDescription>
          </div>
          {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
        </div>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {error ? (
          <div className="text-destructive text-sm py-4">Failed to load sweep logs.</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Trigger</TableHead>
                <TableHead>Added</TableHead>
                <TableHead>Removed</TableHead>
                <TableHead>Total Orgs</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data ?? []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No sweep runs yet.
                  </TableCell>
                </TableRow>
              ) : (
                data!.map((r) => {
                  const ok = !r.error_message;
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="whitespace-nowrap">
                        {new Date(r.run_started_at).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Badge variant={r.trigger_type === "cron" ? "secondary" : "outline"}>
                          {r.trigger_type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-green-600 font-medium">+{r.added_count}</TableCell>
                      <TableCell className="text-orange-600 font-medium">-{r.removed_count}</TableCell>
                      <TableCell>{r.total_orgs}</TableCell>
                      <TableCell>{formatDuration(r.duration_ms)}</TableCell>
                      <TableCell>
                        {ok ? (
                          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300">
                            Success
                          </Badge>
                        ) : (
                          <Badge variant="destructive" title={r.error_message || ""}>
                            Error
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
