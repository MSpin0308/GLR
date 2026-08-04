import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { CheckCircle, XCircle, Clock, Search, FileText, Loader2, RefreshCw, Rocket, BarChart3 } from "lucide-react";

const BRIDGE_URL = (import.meta as any).env?.VITE_AGENT_BRIDGE_URL || window.location.origin;

interface QueueEntry {
  id: string;
  method_id: string;
  state: string;
  status: string;
  priority: string;
  authority_refs: string[];
  forms_refs: string[];
  filing_court_level: string;
  notice_requirements: string;
  service_requirements: string;
  waiting_periods_deadlines: string;
  research_confidence: number;
  researched_by: string;
  submitted_at: string;
  approved_at: string | null;
  approved_by: string | null;
  notes: string;
}

interface QueueStats {
  total: number;
  unmapped: number;
  in_progress: number;
  draft: number;
  approved: number;
  high_priority_remaining: number;
  low_priority_remaining: number;
  coverage_percent: number;
}

export default function ResearchQueuePage() {
  const [stats, setStats] = useState<QueueStats | null>(null);
  const [entries, setEntries] = useState<QueueEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("drafts");
  const [approving, setApproving] = useState<string | null>(null);
  const [stateFilter, setStateFilter] = useState<string>("all");

  // Helper: plain English method descriptions
  const getMethodDescription = (methodId: string): string => {
    const descriptions: Record<string, string> = {
      wage_garnishment: "Garnish debtor's wages directly from their employer",
      bank_levy: "Freeze and seize funds from debtor's bank account",
      debtor_examination: "Court-ordered examination to discover debtor's assets and income",
      writ_of_execution: "Court order authorizing sheriff to seize debtor's property",
      personal_property_levy: "Seize debtor's personal property (equipment, inventory, etc.)",
      vehicle_seizure: "Seize debtor's vehicle(s) for sale",
      charging_order: "Intercept distributions from debtor's LLC/partnership interest",
      judgment_lien_real_property: "Place lien on debtor's real property (house, land, etc.)",
      forced_sale: "Force sale of debtor's real property to satisfy judgment",
      abstract_of_judgment: "Record judgment as lien against all debtor's property in the county",
      judgment_domestication: "Register out-of-state judgment for enforcement in this state",
      judgment_renewal: "Renew judgment before it expires to maintain enforceability",
      post_judgment_interrogatories: "Written questions the debtor must answer under oath about assets",
      requests_for_production: "Demand debtor produce documents (bank statements, tax returns, etc.)",
      subpoena_third_party: "Compel a third party (bank, employer) to produce records",
      accounts_receivable_garnishment: "Garnish money owed to debtor by their customers/clients",
      rent_garnishment: "Intercept rental income from debtor's tenants",
      assignment_orders: "Court order assigning debtor's income streams to creditor",
      motion_to_compel: "Ask court to force debtor to comply with discovery orders",
      civil_contempt: "Ask court to hold debtor in contempt for defying court orders",
      till_tap: "Place levy on cash register receipts of debtor's business",
      keeper_levy: "Install a keeper at debtor's business to collect daily receipts",
      turnover_order: "Court order requiring debtor to turn over specific property",
      sheriffs_sale: "Public auction of seized property conducted by the sheriff",
    };
    return descriptions[methodId] || `Enforcement method: ${methodId.replace(/_/g, " ")}`;
  };

  const getStateName = (code: string): string => {
    const names: Record<string, string> = { WI: "Wisconsin", MI: "Michigan", IN: "Indiana", IL: "Illinois", MN: "Minnesota" };
    return names[code] || code;
  };

  const getStatuteUrl = (state: string, ref: string): string => {
    const bases: Record<string, string> = {
      WI: "https://docs.legis.wisconsin.gov/statutes/",
      MI: "https://www.legislature.mi.gov/Laws/MCL",
      IN: "https://iga.in.gov/laws/current/ic/",
      IL: "https://www.ilga.gov/legislation/ilcs/ilcs.asp",
      MN: "https://www.revisor.mn.gov/statutes/",
    };
    return bases[state] || `https://www.google.com/search?q=${encodeURIComponent(`${ref} ${getStateName(state)} statute`)}`;
  };

  const fetchStats = async () => {
    try {
      const res = await fetch(`${BRIDGE_URL}/api/glrs/case-status/research-queue/stats`);
      if (res.ok) setStats(await res.json());
    } catch (e) { console.error(e); }
  };

  const fetchEntries = async (status?: string) => {
    setLoading(true);
    try {
      const url = status ? `${BRIDGE_URL}/api/glrs/case-status/research-queue?status=${status}` : `${BRIDGE_URL}/api/glrs/case-status/research-queue`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setEntries(data.entries || []);
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleApprove = async (entryId: string) => {
    setApproving(entryId);
    try {
      const res = await fetch(`${BRIDGE_URL}/api/glrs/case-status/research-queue/approve/${entryId}?user_id=admin`, { method: "POST" });
      if (res.ok) {
        toast.success("Mapping approved — method is now available for enforcement");
        fetchEntries(activeTab === "all" ? undefined : activeTab);
        fetchStats();
      }
    } catch (e) { toast.error("Approval failed"); }
    finally { setApproving(null); }
  };

  const handleSeedQueue = async () => {
    try {
      const res = await fetch(`${BRIDGE_URL}/api/glrs/case-status/research-queue/seed-unmapped`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        toast.success(`Seeded ${data.added} new items. ${data.high_priority_unmapped} high priority.`);
        fetchStats();
        fetchEntries(activeTab === "all" ? undefined : activeTab);
      }
    } catch (e) { toast.error("Seed failed"); }
  };

  useEffect(() => { fetchStats(); }, []);
  useEffect(() => { fetchEntries(activeTab === "all" ? undefined : activeTab === "drafts" ? "draft" : activeTab); }, [activeTab]);

  const filteredEntries = stateFilter === "all" ? entries : entries.filter(e => e.state === stateFilter);

  const statusColors: Record<string, string> = {
    unmapped: "bg-gray-100 text-gray-700",
    in_progress: "bg-blue-100 text-blue-700",
    draft: "bg-amber-100 text-amber-700",
    approved: "bg-green-100 text-green-700",
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="max-w-7xl mx-auto space-y-6" data-testid="research-queue-page">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">State Mapping Research Queue</h1>
            <p className="text-muted-foreground text-sm">Review and approve agent-researched enforcement method mappings per state</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => { fetchStats(); fetchEntries(activeTab === "all" ? undefined : activeTab); }}>
              <RefreshCw className="h-4 w-4 mr-1" /> Refresh
            </Button>
            <Button size="sm" onClick={handleSeedQueue}>
              <Rocket className="h-4 w-4 mr-1" /> Seed Unmapped
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
            <Card><CardContent className="pt-4 text-center">
              <div className="text-2xl font-bold">{stats.total}</div>
              <div className="text-xs text-muted-foreground">Total</div>
            </CardContent></Card>
            <Card><CardContent className="pt-4 text-center">
              <div className="text-2xl font-bold text-gray-600">{stats.unmapped}</div>
              <div className="text-xs text-muted-foreground">Unmapped</div>
            </CardContent></Card>
            <Card><CardContent className="pt-4 text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.in_progress}</div>
              <div className="text-xs text-muted-foreground">In Progress</div>
            </CardContent></Card>
            <Card><CardContent className="pt-4 text-center">
              <div className="text-2xl font-bold text-amber-600">{stats.draft}</div>
              <div className="text-xs text-muted-foreground">Drafts</div>
            </CardContent></Card>
            <Card><CardContent className="pt-4 text-center">
              <div className="text-2xl font-bold text-green-600">{stats.approved}</div>
              <div className="text-xs text-muted-foreground">Approved</div>
            </CardContent></Card>
            <Card><CardContent className="pt-4 text-center">
              <div className="text-2xl font-bold text-red-600">{stats.high_priority_remaining}</div>
              <div className="text-xs text-muted-foreground">High Priority</div>
            </CardContent></Card>
            <Card><CardContent className="pt-4 text-center">
              <div className="text-2xl font-bold text-gray-400">{stats.low_priority_remaining}</div>
              <div className="text-xs text-muted-foreground">Low Priority</div>
            </CardContent></Card>
            <Card className="border-primary/30"><CardContent className="pt-4 text-center">
              <div className="text-2xl font-bold text-primary">{stats.coverage_percent}%</div>
              <div className="text-xs text-muted-foreground">Coverage</div>
            </CardContent></Card>
          </div>
        )}

        {/* Filters + Tabs */}
        <div className="flex items-center gap-3">
          <Select value={stateFilter} onValueChange={setStateFilter}>
            <SelectTrigger className="w-32"><SelectValue placeholder="State" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All States</SelectItem>
              <SelectItem value="WI">Wisconsin</SelectItem>
              <SelectItem value="MI">Michigan</SelectItem>
              <SelectItem value="IN">Indiana</SelectItem>
              <SelectItem value="IL">Illinois</SelectItem>
              <SelectItem value="MN">Minnesota</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="drafts">Drafts to Review {stats?.draft ? `(${stats.draft})` : ""}</TabsTrigger>
            <TabsTrigger value="unmapped">Unmapped</TabsTrigger>
            <TabsTrigger value="in_progress">In Progress</TabsTrigger>
            <TabsTrigger value="approved">Approved</TabsTrigger>
            <TabsTrigger value="all">All</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-4">
            {loading ? (
              <div className="flex items-center justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
            ) : filteredEntries.length === 0 ? (
              <Card><CardContent className="py-12 text-center text-muted-foreground">
                {activeTab === "drafts" ? "No drafts pending review" : `No ${activeTab} entries`}
              </CardContent></Card>
            ) : (
              <div className="space-y-3">
                {filteredEntries.slice(0, 50).map((entry) => (
                  <Card key={entry.id} className={entry.priority === "high" ? "border-l-4 border-l-red-400" : ""} data-testid={`queue-entry-${entry.id}`}>
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold text-sm capitalize">{entry.method_id.replace(/_/g, " ")}</span>
                            <Badge variant="outline" className="text-[10px]">{entry.state}</Badge>
                            <Badge className={`text-[10px] ${statusColors[entry.status] || "bg-gray-100"}`}>{entry.status}</Badge>
                            {entry.priority === "high" && <Badge variant="destructive" className="text-[10px]">Top 25</Badge>}
                          </div>

                          {/* Plain English description */}
                          <p className="text-xs text-muted-foreground mb-2">
                            {getMethodDescription(entry.method_id)} in {getStateName(entry.state)}.
                            {entry.status === "unmapped" && " This method has not been researched yet for this state."}
                            {entry.status === "draft" && " Agent has researched this — review the details below and approve if correct."}
                            {entry.status === "approved" && " This method is fully mapped and available for enforcement."}
                          </p>

                          {/* Research details for drafts/approved */}
                          {(entry.status === "draft" || entry.status === "approved") && (
                            <div className="mt-2 space-y-1.5 text-xs bg-muted/30 p-3 rounded-lg">
                              {entry.authority_refs?.length > 0 && (
                                <div>
                                  <span className="font-medium">Statutes: </span>
                                  {entry.authority_refs.map((ref: string, i: number) => (
                                    <span key={i}>
                                      <a href={getStatuteUrl(entry.state, ref)} target="_blank" rel="noopener noreferrer"
                                        className="text-blue-600 underline hover:text-blue-800">{ref}</a>
                                      {i < entry.authority_refs.length - 1 && ", "}
                                    </span>
                                  ))}
                                </div>
                              )}
                              {entry.forms_refs?.length > 0 && (
                                <div><span className="font-medium">Court Forms: </span> {entry.forms_refs.join(", ")}</div>
                              )}
                              {entry.filing_court_level && (
                                <div><span className="font-medium">Where to File: </span> {entry.filing_court_level}</div>
                              )}
                              {entry.notice_requirements && (
                                <div><span className="font-medium">Notice Required: </span> {entry.notice_requirements}</div>
                              )}
                              {entry.service_requirements && (
                                <div><span className="font-medium">How to Serve: </span> {entry.service_requirements}</div>
                              )}
                              {entry.waiting_periods_deadlines && (
                                <div><span className="font-medium">Deadlines: </span> {entry.waiting_periods_deadlines}</div>
                              )}
                              {entry.notes && (
                                <div className="text-muted-foreground italic">{entry.notes}</div>
                              )}
                              {entry.research_confidence > 0 && (
                                <div><span className="font-medium">Confidence:</span> {(entry.research_confidence * 100).toFixed(0)}%</div>
                              )}
                              {entry.researched_by && (
                                <div><span className="font-medium">Researched by:</span> {entry.researched_by}</div>
                              )}
                            </div>
                          )}

                          {entry.approved_at && (
                            <div className="mt-1 text-xs text-green-600">
                              Approved by {entry.approved_by} on {new Date(entry.approved_at).toLocaleDateString()}
                            </div>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2 ml-4">
                          {entry.status === "draft" && (
                            <Button
                              size="sm"
                              className="bg-green-600 hover:bg-green-700 text-white"
                              disabled={approving === entry.id}
                              onClick={() => handleApprove(entry.id)}
                              data-testid={`approve-btn-${entry.id}`}
                            >
                              {approving === entry.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle className="h-3 w-3 mr-1" />}
                              Approve
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {filteredEntries.length > 50 && (
                  <p className="text-center text-sm text-muted-foreground">Showing 50 of {filteredEntries.length} entries</p>
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
