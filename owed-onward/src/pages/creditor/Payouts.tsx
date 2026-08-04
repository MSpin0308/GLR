import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Download } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";

interface Payout {
  id: string;
  period_start: string;
  period_end: string;
  total_gross_cents: number;
  costs_total_cents: number;
  creditor_share_cents: number;
  company_share_cents: number;
  tax_year: number;
  finalized: boolean;
  statement_url: string | null;
  created_at: string;
}

export default function Payouts() {
  const navigate = useNavigate();
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPayouts();
  }, []);

  const fetchPayouts = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Get user's organization
      const { data: orgMember } = await supabase
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", user.id)
        .single();

      if (!orgMember) {
        toast.error("You must belong to an organization");
        return;
      }

      // Fetch payouts for organization
      const { data, error } = await supabase
        .from("payouts")
        .select("*")
        .eq("organization_id", orgMember.organization_id)
        .order("period_end", { ascending: false });

      if (error) throw error;
      setPayouts(data || []);
    } catch (error: any) {
      console.error("Error fetching payouts:", error);
      toast.error("Failed to load payouts");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout userRole="creditor">
      <div className="max-w-7xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Payment History</CardTitle>
          <p className="text-sm text-muted-foreground">
            View your payout statements and collection history
          </p>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading payouts...</div>
          ) : payouts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No payout records found. Payouts are generated after successful collections.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Period</TableHead>
                  <TableHead>Gross Collected</TableHead>
                  <TableHead>Costs</TableHead>
                  <TableHead>Your Share</TableHead>
                  <TableHead>Company Share</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Statement</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payouts.map((payout) => (
                  <TableRow key={payout.id}>
                    <TableCell>
                      <div className="text-sm">
                        {new Date(payout.period_start).toLocaleDateString()} -{" "}
                        {new Date(payout.period_end).toLocaleDateString()}
                      </div>
                    </TableCell>
                    <TableCell>${(payout.total_gross_cents / 100).toFixed(2)}</TableCell>
                    <TableCell className="text-muted-foreground">
                      -${(payout.costs_total_cents / 100).toFixed(2)}
                    </TableCell>
                    <TableCell className="font-semibold text-green-600">
                      ${(payout.creditor_share_cents / 100).toFixed(2)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      ${(payout.company_share_cents / 100).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={payout.finalized ? "default" : "secondary"}>
                        {payout.finalized ? "Finalized" : "Provisional"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {payout.statement_url ? (
                        <a
                          href={payout.statement_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button size="sm" variant="outline">
                            <Download className="h-4 w-4 mr-1" />
                            PDF
                          </Button>
                        </a>
                      ) : (
                        <Button size="sm" variant="outline" disabled>
                          <Download className="h-4 w-4 mr-1" />
                          Pending
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      </div>
    </DashboardLayout>
  );
}
