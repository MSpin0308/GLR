import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import {
  DollarSign, Search, Clock, CheckCircle, AlertTriangle, ArrowRight,
  TrendingUp, Building, RefreshCw, Plus, Receipt, Banknote
} from "lucide-react";
import { format } from "date-fns";

const sourceLabels: Record<string, string> = {
  check_employer: "Employer Check", check_debtor: "Debtor Check",
  check_sheriff: "Sheriff Check", check_court: "Court Check",
  ach: "ACH", wire: "Wire", debtor_card: "Card", other: "Other",
};
const statusConfig: Record<string, { color: string; icon: typeof CheckCircle }> = {
  completed: { color: "bg-green-100 text-green-800", icon: CheckCircle },
  released: { color: "bg-green-100 text-green-800", icon: CheckCircle },
  pending: { color: "bg-amber-100 text-amber-800", icon: Clock },
  held: { color: "bg-blue-100 text-blue-800", icon: AlertTriangle },
  failed: { color: "bg-red-100 text-red-800", icon: AlertTriangle },
};

export default function PaymentCenter() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("30");
  const [activeTab, setActiveTab] = useState("overview");

  // All payments
  const { data: payments, isLoading, refetch } = useQuery({
    queryKey: ["payments-all", dateFilter],
    queryFn: async () => {
      const since = new Date(); since.setDate(since.getDate() - parseInt(dateFilter));
      const { data } = await supabase.from("payments")
        .select(`id, amount, status, source, payment_date, reference_number, payer_name, notes, created_at,
          cases!inner(id, case_number, debtor_name, debtor_first_name, debtor_last_name, judgment_state, judgment_county,
            organization_id, organizations(name))`)
        .gte("payment_date", since.toISOString().split("T")[0])
        .order("payment_date", { ascending: false }).limit(200);
      return data || [];
    },
  });

  // Costs ledger
  const { data: costs } = useQuery({
    queryKey: ["costs-ledger", dateFilter],
    queryFn: async () => {
      const since = new Date(); since.setDate(since.getDate() - parseInt(dateFilter));
      const { data } = await supabase.from("case_costs")
        .select(`id, case_id, cost_type, amount, description, recoverable, created_at,
          cases(case_number, debtor_name)`)
        .gte("created_at", since.toISOString())
        .order("created_at", { ascending: false }).limit(100);
      return data || [];
    },
  });

  // Payouts
  const { data: payouts } = useQuery({
    queryKey: ["payouts-all"],
    queryFn: async () => {
      const { data } = await supabase.from("payouts")
        .select(`id, amount, status, payout_date, payout_method, organization_id, organizations(name), created_at`)
        .order("created_at", { ascending: false }).limit(50);
      return data || [];
    },
  });

  const allPayments = payments || [];
  const filtered = allPayments.filter(p => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const dn = p.cases?.debtor_name || `${p.cases?.debtor_first_name || ""} ${p.cases?.debtor_last_name || ""}`;
    return dn.toLowerCase().includes(q) || (p.cases?.case_number || "").includes(q) || (p.reference_number || "").includes(q) || (p.payer_name || "").toLowerCase().includes(q);
  });

  const stats = {
    totalReceived: allPayments.reduce((s, p) => s + (p.amount || 0), 0),
    completed: allPayments.filter(p => p.status === "completed" || p.status === "released").reduce((s, p) => s + (p.amount || 0), 0),
    pending: allPayments.filter(p => p.status === "pending").reduce((s, p) => s + (p.amount || 0), 0),
    held: allPayments.filter(p => p.status === "held").reduce((s, p) => s + (p.amount || 0), 0),
    totalCosts: (costs || []).reduce((s, c) => s + ((c as any).amount || 0), 0),
    totalPayouts: (payouts || []).reduce((s, p) => s + ((p as any).amount || 0), 0),
    count: allPayments.length,
  };

  const renderPaymentRow = (p: any) => {
    const dn = p.cases?.debtor_name || `${p.cases?.debtor_first_name || ""} ${p.cases?.debtor_last_name || ""}`.trim();
    const sc = statusConfig[p.status] || statusConfig.pending;
    const StatusIcon = sc.icon;
    return (
      <div key={p.id} className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer"
        onClick={() => navigate(`/admin/cases/${p.cases?.id}`)}>
        <StatusIcon className="h-4 w-4 shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium">${(p.amount || 0).toLocaleString()}</span>
            <Badge className={`text-[10px] ${sc.color}`}>{p.status}</Badge>
            <Badge variant="outline" className="text-[10px]">{sourceLabels[p.source] || p.source}</Badge>
          </div>
          <div className="text-xs text-muted-foreground mt-0.5 flex gap-3 flex-wrap">
            <span>{dn}</span>
            <span>{p.cases?.case_number}</span>
            {(p.cases?.organizations as any)?.name && <span><Building className="h-3 w-3 inline mr-0.5" />{(p.cases.organizations as any).name}</span>}
            {p.reference_number && <span>Ref: {p.reference_number}</span>}
          </div>
        </div>
        <span className="text-xs text-muted-foreground shrink-0">{p.payment_date ? format(new Date(p.payment_date), "MMM d") : ""}</span>
      </div>
    );
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Payment Center</h1>
            <p className="text-muted-foreground">All payments, costs, distributions, and payouts</p>
          </div>
          <div className="flex gap-2">
            <select value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="text-sm border rounded px-2 py-1.5">
              <option value="7">7 days</option><option value="30">30 days</option>
              <option value="90">90 days</option><option value="365">1 year</option>
            </select>
            <Button variant="outline" size="sm" onClick={() => refetch()}><RefreshCw className="h-4 w-4" /></Button>
            <Button size="sm" onClick={() => navigate("/admin/manual-payment")}><Plus className="h-4 w-4 mr-1" /> Record Payment</Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          <Card><CardContent className="pt-4 pb-3"><span className="text-xs text-muted-foreground">Received</span><div className="text-xl font-bold">${stats.totalReceived.toLocaleString()}</div><span className="text-[10px] text-muted-foreground">{stats.count} payments</span></CardContent></Card>
          <Card><CardContent className="pt-4 pb-3"><span className="text-xs text-green-600">Completed</span><div className="text-xl font-bold text-green-600">${stats.completed.toLocaleString()}</div></CardContent></Card>
          <Card><CardContent className="pt-4 pb-3"><span className="text-xs text-amber-600">Pending</span><div className="text-xl font-bold text-amber-600">${stats.pending.toLocaleString()}</div></CardContent></Card>
          <Card><CardContent className="pt-4 pb-3"><span className="text-xs text-blue-600">On Hold</span><div className="text-xl font-bold text-blue-600">${stats.held.toLocaleString()}</div></CardContent></Card>
          <Card><CardContent className="pt-4 pb-3"><span className="text-xs text-red-600">Total Costs</span><div className="text-xl font-bold text-red-600">${stats.totalCosts.toLocaleString()}</div></CardContent></Card>
          <Card><CardContent className="pt-4 pb-3"><span className="text-xs text-purple-600">Paid Out</span><div className="text-xl font-bold text-purple-600">${stats.totalPayouts.toLocaleString()}</div></CardContent></Card>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search by debtor, case number, check number, or payer..." className="pl-10" />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="overview"><DollarSign className="h-3 w-3 mr-1" /> Payments</TabsTrigger>
            <TabsTrigger value="distribute"><ArrowRight className="h-3 w-3 mr-1" /> Distribute</TabsTrigger>
            <TabsTrigger value="costs"><Receipt className="h-3 w-3 mr-1" /> Costs Ledger</TabsTrigger>
            <TabsTrigger value="payouts"><Banknote className="h-3 w-3 mr-1" /> Payouts</TabsTrigger>
          </TabsList>

          {/* Payments Tab */}
          <TabsContent value="overview">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Recent Payments ({filtered.length})</CardTitle></CardHeader>
              <CardContent>
                {isLoading ? <div className="py-8 text-center text-muted-foreground">Loading...</div> :
                  filtered.length === 0 ? <div className="py-8 text-center text-muted-foreground"><DollarSign className="h-8 w-8 mx-auto mb-2 opacity-30" /><p>No payments found</p></div> :
                  <div className="space-y-2">{filtered.map(renderPaymentRow)}</div>}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Distribute Tab */}
          <TabsContent value="distribute">
            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm">Ready to Distribute</CardTitle>
                <Button size="sm" variant="outline" onClick={() => navigate("/admin/payment-distribution")}>Full Distribution Page</Button>
              </CardHeader>
              <CardContent>
                {allPayments.filter(p => p.status === "completed" || p.status === "released").length === 0 ?
                  <div className="py-8 text-center text-muted-foreground"><p>No payments ready for distribution</p></div> :
                  <div className="space-y-2">
                    {allPayments.filter(p => p.status === "completed" || p.status === "released").slice(0, 20).map(renderPaymentRow)}
                  </div>}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Costs Ledger Tab */}
          <TabsContent value="costs">
            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm">Case Costs ({(costs || []).length})</CardTitle>
                <Button size="sm" variant="outline" onClick={() => navigate("/admin/costs-ledger")}>Full Ledger</Button>
              </CardHeader>
              <CardContent>
                {(costs || []).length === 0 ? <div className="py-8 text-center text-muted-foreground"><p>No costs recorded</p></div> :
                  <div className="space-y-2">
                    {(costs || []).slice(0, 20).map((c: any) => (
                      <div key={c.id} className="flex items-center justify-between p-2 rounded border text-sm">
                        <div>
                          <span className="font-medium">${(c.amount || 0).toFixed(2)}</span>
                          <span className="text-muted-foreground ml-2">{c.description || c.cost_type}</span>
                          <span className="text-xs text-muted-foreground ml-2">{c.cases?.case_number} — {c.cases?.debtor_name}</span>
                        </div>
                        <Badge variant={c.recoverable ? "default" : "secondary"} className="text-[10px]">{c.recoverable ? "Recoverable" : "Internal"}</Badge>
                      </div>
                    ))}
                  </div>}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payouts Tab */}
          <TabsContent value="payouts">
            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm">Client Payouts ({(payouts || []).length})</CardTitle>
                <Button size="sm" variant="outline" onClick={() => navigate("/admin/payouts")}>Full Payouts Page</Button>
              </CardHeader>
              <CardContent>
                {(payouts || []).length === 0 ? <div className="py-8 text-center text-muted-foreground"><p>No payouts recorded</p></div> :
                  <div className="space-y-2">
                    {(payouts || []).slice(0, 20).map((p: any) => (
                      <div key={p.id} className="flex items-center justify-between p-2 rounded border text-sm">
                        <div>
                          <span className="font-medium">${(p.amount || 0).toLocaleString()}</span>
                          <span className="text-muted-foreground ml-2">{(p.organizations as any)?.name || "Unknown"}</span>
                          <span className="text-xs text-muted-foreground ml-2">{p.payout_method}</span>
                        </div>
                        <Badge className={`text-[10px] ${p.status === "completed" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>{p.status}</Badge>
                      </div>
                    ))}
                  </div>}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
