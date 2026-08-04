import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import {
  Building, Users, Search, RefreshCw, ArrowRight, DollarSign,
  FileText, Clock, AlertTriangle, TrendingUp, Award, Eye, Filter
} from "lucide-react";
import { toast } from "sonner";

interface ClientRow {
  id: string;
  name: string;
  contact_email: string;
  contact_phone: string;
  state: string;
  city: string;
  is_individual: boolean;
  is_partner: boolean;
  partner_type: string | null;
  account_status: string;
  created_at: string;
  // Computed
  total_cases: number;
  active_cases: number;
  pending_cases: number;
  closed_cases: number;
  total_judgment_value: number;
  total_collected: number;
  last_activity: string | null;
  has_stalled_cases: boolean;
  needs_attention: boolean;
}

export default function ClientDirectory() {
  const navigate = useNavigate();
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [stateFilter, setStateFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all"); // all, clients, partners
  const [sortBy, setSortBy] = useState("activity"); // activity, value, cases, name

  const fetchClients = async () => {
    setLoading(true);
    try {
      const { data: orgs, error } = await supabase
        .from("organizations")
        .select("id, name, contact_email, contact_phone, state, city, is_individual, is_partner, partner_type, account_status, created_at")
        .order("name");

      if (error) throw error;

      // Get case stats per org
      const enriched = await Promise.all((orgs || []).map(async (org) => {
        const { data: cases } = await supabase
          .from("cases")
          .select("id, status, original_judgment_amount, updated_at")
          .eq("organization_id", org.id);

        const allCases = cases || [];
        const active = allCases.filter(c => c.status === "active" || c.status === "enforcement");
        const pending = allCases.filter(c => ["pending_review", "contract_pending", "acknowledgment_pending"].includes(c.status || ""));
        const closed = allCases.filter(c => c.status === "closed");
        const totalValue = allCases.reduce((s, c) => s + (c.original_judgment_amount || 0), 0);

        // Get total collected
        const { data: payments } = await supabase
          .from("payments")
          .select("amount")
          .in("case_id", allCases.map(c => c.id))
          .in("status", ["completed", "released"]);
        const collected = (payments || []).reduce((s, p) => s + (p.amount || 0), 0);

        // Last activity
        const lastUpdate = allCases.sort((a, b) =>
          new Date(b.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime()
        )[0]?.updated_at;

        // Stalled = active case with no update in 30+ days
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const hasStalled = active.some(c => new Date(c.updated_at || 0) < thirtyDaysAgo);

        return {
          ...org,
          total_cases: allCases.length,
          active_cases: active.length,
          pending_cases: pending.length,
          closed_cases: closed.length,
          total_judgment_value: totalValue,
          total_collected: collected,
          last_activity: lastUpdate,
          has_stalled_cases: hasStalled,
          needs_attention: pending.length > 0 || hasStalled,
        } as ClientRow;
      }));

      // Store all enriched clients - filtering happens in useMemo
      setClients(enriched);
    } catch (e) {
      toast.error("Failed to load clients");
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchClients(); }, []);

  const filtered = useMemo(() => {
    let result = clients;

    // Default: only show clients with active/pending cases or partners
    // "show_all" overrides to show everyone including done/archived
    if (statusFilter !== "show_all") {
      result = result.filter(c => c.active_cases > 0 || c.is_partner || c.pending_cases > 0);
    }

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      result = result.filter(c => c.name.toLowerCase().includes(q) || (c.contact_email || "").toLowerCase().includes(q));
    }
    if (stateFilter !== "all") result = result.filter(c => c.state === stateFilter);
    if (statusFilter === "active") result = result.filter(c => c.active_cases > 0);
    if (statusFilter === "pending") result = result.filter(c => c.pending_cases > 0);
    if (statusFilter === "stalled") result = result.filter(c => c.has_stalled_cases);
    // "all" and "show_all" show everything (show_all bypasses the active-only filter)
    if (typeFilter === "clients") result = result.filter(c => !c.is_partner);
    if (typeFilter === "partners") result = result.filter(c => c.is_partner);

    // Sort
    if (sortBy === "activity") result.sort((a, b) => new Date(b.last_activity || 0).getTime() - new Date(a.last_activity || 0).getTime());
    if (sortBy === "value") result.sort((a, b) => b.total_judgment_value - a.total_judgment_value);
    if (sortBy === "cases") result.sort((a, b) => b.total_cases - a.total_cases);
    if (sortBy === "name") result.sort((a, b) => a.name.localeCompare(b.name));

    return result;
  }, [clients, searchTerm, stateFilter, statusFilter, typeFilter, sortBy]);

  const stats = {
    total: clients.length,
    withActiveCases: clients.filter(c => c.active_cases > 0).length,
    partners: clients.filter(c => c.is_partner).length,
    needsAttention: clients.filter(c => c.needs_attention).length,
    totalPipeline: clients.reduce((s, c) => s + c.total_judgment_value, 0),
    totalCollected: clients.reduce((s, c) => s + c.total_collected, 0),
  };

  const daysAgo = (date: string | null) => {
    if (!date) return "Never";
    const d = Math.floor((Date.now() - new Date(date).getTime()) / 86400000);
    if (d === 0) return "Today";
    if (d === 1) return "Yesterday";
    if (d < 30) return `${d}d ago`;
    return `${Math.floor(d / 30)}mo ago`;
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Client Directory</h1>
            <p className="text-muted-foreground">{stats.total} clients · ${stats.totalPipeline.toLocaleString()} pipeline · ${stats.totalCollected.toLocaleString()} collected</p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchClients}><RefreshCw className="h-4 w-4" /></Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          <Card className="cursor-pointer hover:bg-muted/50" onClick={() => setStatusFilter("all")}>
            <CardContent className="pt-3 pb-2"><span className="text-xs text-muted-foreground">Total</span><div className="text-xl font-bold">{stats.total}</div></CardContent></Card>
          <Card className="cursor-pointer hover:bg-muted/50" onClick={() => setStatusFilter("active")}>
            <CardContent className="pt-3 pb-2"><span className="text-xs text-green-600">Active Cases</span><div className="text-xl font-bold text-green-600">{stats.withActiveCases}</div></CardContent></Card>
          <Card className="cursor-pointer hover:bg-muted/50" onClick={() => setTypeFilter("partners")}>
            <CardContent className="pt-3 pb-2"><span className="text-xs text-purple-600">Partners</span><div className="text-xl font-bold text-purple-600">{stats.partners}</div></CardContent></Card>
          <Card className="cursor-pointer hover:bg-muted/50" onClick={() => setStatusFilter("stalled")}>
            <CardContent className="pt-3 pb-2"><span className="text-xs text-amber-600">Needs Attention</span><div className="text-xl font-bold text-amber-600">{stats.needsAttention}</div></CardContent></Card>
          <Card><CardContent className="pt-3 pb-2"><span className="text-xs text-muted-foreground">Pipeline</span><div className="text-lg font-bold">${stats.totalPipeline.toLocaleString()}</div></CardContent></Card>
          <Card><CardContent className="pt-3 pb-2"><span className="text-xs text-green-600">Collected</span><div className="text-lg font-bold text-green-600">${stats.totalCollected.toLocaleString()}</div></CardContent></Card>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Search by name or email..." className="pl-10" />
          </div>
          <Select value={stateFilter} onValueChange={setStateFilter}>
            <SelectTrigger className="w-[120px]"><SelectValue placeholder="State" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All States</SelectItem>
              <SelectItem value="MI">MI</SelectItem><SelectItem value="IN">IN</SelectItem>
              <SelectItem value="IL">IL</SelectItem><SelectItem value="WI">WI</SelectItem>
              <SelectItem value="MN">MN</SelectItem></SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent><SelectItem value="all">Active Clients</SelectItem>
              <SelectItem value="active">With Active Cases</SelectItem><SelectItem value="pending">Pending Work</SelectItem>
              <SelectItem value="stalled">Stalled (30d+)</SelectItem>
              <SelectItem value="show_all">Show All (incl. done)</SelectItem></SelectContent>
          </Select>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[120px]"><SelectValue placeholder="Type" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All Types</SelectItem>
              <SelectItem value="clients">Clients</SelectItem><SelectItem value="partners">Partners</SelectItem></SelectContent>
          </Select>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-[130px]"><SelectValue placeholder="Sort" /></SelectTrigger>
            <SelectContent><SelectItem value="activity">Recent Activity</SelectItem>
              <SelectItem value="value">Judgment Value</SelectItem><SelectItem value="cases">Case Count</SelectItem>
              <SelectItem value="name">Name</SelectItem></SelectContent>
          </Select>
        </div>

        {/* Client List */}
        {loading ? (
          <div className="text-center py-12 text-muted-foreground">Loading clients...</div>
        ) : filtered.length === 0 ? (
          <Card><CardContent className="text-center py-12"><Building className="h-10 w-10 mx-auto mb-3 opacity-30" /><p className="text-muted-foreground">No clients found</p></CardContent></Card>
        ) : (
          <div className="space-y-2">
            {filtered.map(client => (
              <Card key={client.id} className={`hover:shadow-sm transition-shadow cursor-pointer ${client.needs_attention ? "border-l-4 border-l-amber-400" : ""}`}
                onClick={() => navigate(`/admin/client/${client.id}/cases`, { state: { clientName: client.name } })}>
                <CardContent className="flex items-center gap-4 py-3">
                  {/* Name + badges */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-medium truncate">{client.name}</h4>
                      {client.is_partner && <Badge className="bg-purple-100 text-purple-800 text-[10px]"><Award className="h-2.5 w-2.5 mr-0.5" />{client.partner_type || "Partner"}</Badge>}
                      {client.is_individual && <Badge variant="outline" className="text-[10px]">Individual</Badge>}
                      {client.has_stalled_cases && <Badge variant="destructive" className="text-[10px]"><AlertTriangle className="h-2.5 w-2.5 mr-0.5" />Stalled</Badge>}
                      {client.pending_cases > 0 && <Badge className="bg-amber-100 text-amber-800 text-[10px]">{client.pending_cases} pending</Badge>}
                    </div>
                    <div className="flex gap-3 text-xs text-muted-foreground mt-1">
                      {client.state && <span>{client.city ? `${client.city}, ` : ""}{client.state}</span>}
                      <span>{client.contact_email}</span>
                      <span>Active: {daysAgo(client.last_activity)}</span>
                    </div>
                  </div>

                  {/* Metrics */}
                  <div className="flex gap-4 shrink-0 text-center">
                    <div>
                      <div className="text-sm font-semibold">{client.total_cases}</div>
                      <div className="text-[10px] text-muted-foreground">Cases</div>
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-green-600">{client.active_cases}</div>
                      <div className="text-[10px] text-muted-foreground">Active</div>
                    </div>
                    <div>
                      <div className="text-sm font-semibold">${client.total_judgment_value.toLocaleString()}</div>
                      <div className="text-[10px] text-muted-foreground">Value</div>
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-green-600">${client.total_collected.toLocaleString()}</div>
                      <div className="text-[10px] text-muted-foreground">Collected</div>
                    </div>
                  </div>

                  <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
