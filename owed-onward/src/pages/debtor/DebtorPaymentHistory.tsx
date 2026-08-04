import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { DollarSign, Clock, CheckCircle, XCircle } from "lucide-react";

interface Payment {
  id: string;
  amount: number;
  status: string;
  source: string;
  created_at: string;
  reference_number?: string;
}

const STATUS_CONFIG: Record<string, { color: string; icon: React.ElementType }> = {
  completed: { color: "bg-green-100 text-green-800", icon: CheckCircle },
  pending: { color: "bg-yellow-100 text-yellow-800", icon: Clock },
  held: { color: "bg-blue-100 text-blue-800", icon: Clock },
  failed: { color: "bg-red-100 text-red-800", icon: XCircle },
  reversed: { color: "bg-red-100 text-red-800", icon: XCircle },
};

export default function DebtorPaymentHistory() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [totals, setTotals] = useState({ paid: 0, pending: 0 });

  useEffect(() => {
    const fetchPayments = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get debtor's case
      const { data: caseData } = await supabase
        .from("cases")
        .select("id")
        .eq("debtor_user_id", user.id)
        .maybeSingle();

      if (caseData) {
        const { data } = await supabase
          .from("payments")
          .select("id, amount, status, source, created_at, reference_number")
          .eq("case_id", caseData.id)
          .order("created_at", { ascending: false });

        const paymentList = data || [];
        setPayments(paymentList);
        setTotals({
          paid: paymentList.filter(p => p.status === "completed").reduce((s, p) => s + p.amount, 0),
          pending: paymentList.filter(p => p.status === "pending" || p.status === "held").reduce((s, p) => s + p.amount, 0),
        });
      }
      setLoading(false);
    };
    fetchPayments();
  }, []);

  return (
    <DashboardLayout userRole="debtor">
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Payment History</h1>

        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <span className="text-sm text-muted-foreground">Total Paid</span>
              </div>
              <div className="text-2xl font-bold text-green-600">${(totals?.paid || 0).toLocaleString()}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="h-4 w-4 text-amber-500" />
                <span className="text-sm text-muted-foreground">Pending</span>
              </div>
              <div className="text-2xl font-bold text-amber-600">${(totals?.pending || 0).toLocaleString()}</div>
            </CardContent>
          </Card>
        </div>

        {loading ? (
          <div className="text-center py-12 text-muted-foreground">Loading payment history...</div>
        ) : payments.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <DollarSign className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground">No payments recorded yet.</p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">All Payments ({payments.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {payments.map(p => {
                const config = STATUS_CONFIG[p.status] || STATUS_CONFIG.pending;
                const Icon = config.icon;
                return (
                  <div key={p.id} className="flex items-center justify-between p-3 rounded-lg border">
                    <div className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" />
                      <div>
                        <p className="font-medium">${(p?.amount || 0).toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(p.created_at).toLocaleDateString()} · {p.source === "debtor_card" ? "Card" : p.source === "ach" ? "ACH" : p.source}
                          {p.reference_number && ` · Ref: ${p.reference_number}`}
                        </p>
                      </div>
                    </div>
                    <Badge className={config.color}>{p.status}</Badge>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
