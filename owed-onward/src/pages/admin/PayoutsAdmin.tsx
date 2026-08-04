import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, Check, FileText } from "lucide-react";

interface Payout {
  id: string;
  organization_id: string;
  period_start: string;
  period_end: string;
  total_gross_cents: number;
  costs_total_cents: number;
  creditor_share_cents: number;
  company_share_cents: number;
  finalized: boolean;
  statement_url: string | null;
  tax_year: number | null;
  created_at: string;
  organizations: {
    name: string;
  };
}

export default function PayoutsAdmin() {
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [loading, setLoading] = useState(true);
  const [finalizing, setFinalizing] = useState<string | null>(null);
  const [generating1099, setGenerating1099] = useState<string | null>(null);

  useEffect(() => {
    fetchPayouts();
  }, []);

  const fetchPayouts = async () => {
    const { data, error } = await supabase
      .from("payouts")
      .select(`
        *,
        organizations (
          name
        )
      `)
      .order("created_at", { ascending: false });

    if (error) {
      toast.error("Failed to load payouts");
      console.error(error);
    } else {
      setPayouts(data as any || []);
    }
    setLoading(false);
  };

  const handleFinalizePayout = async (payoutId: string) => {
    setFinalizing(payoutId);
    try {
      const { data, error } = await supabase.functions.invoke('finalize-payout', {
        body: { payout_id: payoutId },
      });

      if (error) throw error;

      if (data.success) {
        toast.success(`Payout finalized: $${data.creditor_share.toFixed(2)}`);
        await fetchPayouts();
      } else {
        throw new Error(data.error || 'Failed to finalize');
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to finalize payout");
      console.error(err);
    } finally {
      setFinalizing(null);
    }
  };

  const handleGenerate1099 = async (orgId: string, taxYear: number) => {
    setGenerating1099(orgId);
    try {
      const { data, error } = await supabase.functions.invoke('generate-1099', {
        body: { organization_id: orgId, tax_year: taxYear },
      });

      if (error) throw error;

      if (data.success) {
        toast.success(`1099 generated: $${data.summary.total_income.toFixed(2)}`);
      } else {
        throw new Error(data.error || 'Failed to generate 1099');
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to generate 1099");
      console.error(err);
    } finally {
      setGenerating1099(null);
    }
  };

  if (loading) {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Payouts (Admin View)</h1>
        <p className="text-muted-foreground mt-2">
          All generated payout statements across organizations
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Payout History</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organization</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Gross Collected</TableHead>
                <TableHead>Costs</TableHead>
                <TableHead>Creditor Share</TableHead>
                <TableHead>Company Share</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Statement</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payouts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-muted-foreground">
                    No payouts generated yet
                  </TableCell>
                </TableRow>
              ) : (
                payouts.map((payout) => (
                  <TableRow key={payout.id}>
                    <TableCell className="font-medium">
                      {payout.organizations?.name || "Unknown"}
                    </TableCell>
                    <TableCell>
                      {payout.period_start} — {payout.period_end}
                    </TableCell>
                    <TableCell>
                      ${(payout.total_gross_cents / 100).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      ${(payout.costs_total_cents / 100).toFixed(2)}
                    </TableCell>
                    <TableCell className="font-semibold text-green-600">
                      ${(payout.creditor_share_cents / 100).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      ${(payout.company_share_cents / 100).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      {payout.finalized ? (
                        <Badge>Finalized</Badge>
                      ) : (
                        <Badge variant="outline">Provisional</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {payout.statement_url ? (
                        <a
                          href={payout.statement_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline flex items-center gap-1"
                        >
                          View <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {!payout.finalized && (
                          <Button
                            size="sm"
                            onClick={() => handleFinalizePayout(payout.id)}
                            disabled={finalizing === payout.id}
                          >
                            <Check className="h-4 w-4 mr-1" />
                            {finalizing === payout.id ? "Finalizing..." : "Finalize"}
                          </Button>
                        )}
                        {payout.finalized && payout.tax_year && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleGenerate1099(payout.organization_id, payout.tax_year!)}
                            disabled={generating1099 === payout.organization_id}
                          >
                            <FileText className="h-4 w-4 mr-1" />
                            {generating1099 === payout.organization_id ? "Generating..." : "1099"}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
    </DashboardLayout>
  );
}
