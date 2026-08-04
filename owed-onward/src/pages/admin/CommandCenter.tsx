import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import {
  FileText, Users, DollarSign, Shield, Clock, AlertTriangle,
  CheckCircle, ArrowRight, Bot, Send, Gavel, TrendingUp,
  Bell, Inbox, RefreshCw, Loader2
} from "lucide-react";

const BRIDGE_URL = import.meta.env.VITE_AGENT_BRIDGE_URL || window.location.origin;

interface DashboardCounts {
  leadsNew: number;
  casesPendingReview: number;
  contractsPending: number;
  acknowledgmentsPending: number;
  activeCases: number;
  enforcementActive: number;
  paymentsThisWeek: number;
  paymentsAmountWeek: number;
  renewalsDueSoon: number;
  pipelineValue: number;
}

export default function CommandCenter() {
  const navigate = useNavigate();
  const [counts, setCounts] = useState<DashboardCounts | null>(null);
  const [loading, setLoading] = useState(true);

  // Wednesday chat
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<Array<{ role: string; text: string }>>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Security status
  const [securityOk, setSecurityOk] = useState(true);
  const [agentStatus, setAgentStatus] = useState<any>(null);
  const [deadlineAlerts, setDeadlineAlerts] = useState<any[]>([]);

  useEffect(() => {
    fetchCounts();
    fetchSecurity();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const fetchCounts = async () => {
    try {
      const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
      const [leads, pendingReview, contractPending, ackPending, active, enforcement, payments, pipeline] = await Promise.all([
        supabase.from("leads").select("id", { count: "exact", head: true }).eq("status", "new"),
        supabase.from("cases").select("id", { count: "exact", head: true }).eq("status", "pending_review"),
        supabase.from("cases").select("id", { count: "exact", head: true }).eq("status", "contract_pending"),
        supabase.from("cases").select("id", { count: "exact", head: true }).eq("status", "acknowledgment_pending"),
        supabase.from("cases").select("id", { count: "exact", head: true }).eq("status", "active"),
        supabase.from("enforcement_actions").select("id", { count: "exact", head: true }).eq("status", "active"),
        supabase.from("payments").select("amount").gte("payment_date", weekAgo.toISOString().split("T")[0]),
        supabase.from("cases").select("original_judgment_amount").in("status", ["active", "contract_pending", "acknowledgment_pending", "pending_review"]),
      ]);

      // Fetch deadline alerts from backend
      let renewalCount = 0;
      try {
        const deadRes = await fetch(`${BRIDGE_URL}/api/glrs/strategy/dashboard/deadlines`);
        if (deadRes.ok) {
          const deadData = await deadRes.json();
          renewalCount = deadData.urgent + deadData.warning;
          setDeadlineAlerts(deadData.alerts || []);
        }
      } catch (e) { /* silent */ }

      setCounts({
        leadsNew: leads.count || 0,
        casesPendingReview: pendingReview.count || 0,
        contractsPending: contractPending.count || 0,
        acknowledgmentsPending: ackPending.count || 0,
        activeCases: active.count || 0,
        enforcementActive: enforcement.count || 0,
        paymentsThisWeek: (payments.data || []).length,
        paymentsAmountWeek: (payments.data || []).reduce((s: number, p: any) => s + (p.amount || 0), 0),
        renewalsDueSoon: renewalCount,
        pipelineValue: (pipeline.data || []).reduce((s: number, c: any) => s + (c.original_judgment_amount || 0), 0),
      });
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const fetchSecurity = async () => {
    try {
      const [bridgeRes, budgetRes] = await Promise.all([
        fetch(`${BRIDGE_URL}/api/bridge/status`),
        fetch(`${BRIDGE_URL}/api/mission/router/budget-status`),
      ]);
      const bridge = await bridgeRes.json();
      const budget = await budgetRes.json();
      setAgentStatus({ bridge: bridge.bridge, gateway: bridge.gateway, budget });
      setSecurityOk(bridge.gateway === "online");
    } catch (e) { setSecurityOk(false); }
  };

  const sendToWednesday = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const msg = chatInput;
    setChatMessages(prev => [...prev, { role: "user", text: msg }]);
    setChatInput("");
    setChatLoading(true);
    try {
      const res = await fetch(`${BRIDGE_URL}/api/bridge/chat`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg, agent: "main", session_id: sessionId,
          context: { page_name: "command_center", user_role: "admin" } })
      });
      const data = await res.json();
      if (data.session_id && !sessionId) setSessionId(data.session_id);
      setChatMessages(prev => [...prev, { role: "assistant", text: data.response || "No response" }]);
    } catch (e) {
      setChatMessages(prev => [...prev, { role: "assistant", text: "Connection error. Try again." }]);
    } finally { setChatLoading(false); }
  };

  // Department report triggers - ask Wednesday for specific reports
  const requestReport = (reportType: string, prompt: string) => {
    setChatInput(prompt);
    // Auto-send after a tick
    setTimeout(() => {
      setChatMessages(prev => [...prev, { role: "user", text: prompt }]);
      setChatLoading(true);
      fetch(`${BRIDGE_URL}/api/bridge/chat`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: prompt, agent: "main", session_id: sessionId,
          context: { page_name: "command_center", user_role: "admin" } })
      }).then(r => r.json()).then(data => {
        if (data.session_id && !sessionId) setSessionId(data.session_id);
        setChatMessages(prev => [...prev, { role: "assistant", text: data.response || "No response" }]);
        setChatLoading(false);
      }).catch(() => {
        setChatMessages(prev => [...prev, { role: "assistant", text: "Connection error." }]);
        setChatLoading(false);
      });
      setChatInput("");
    }, 100);
  };

  const DEPARTMENTS = [
    { id: "pmo", name: "PMO", icon: FileText, role: "Pipeline & Ops",
      prompt: "Get me PMO's status report: pipeline counts, stalled cases, overdue deadlines, and task completion rate." },
    { id: "friday", name: "Friday", icon: DollarSign, role: "Finance",
      prompt: "Get me Friday's financial report: revenue this month, pending payouts, AI spend, cost-to-collect ratio, and budget status." },
    { id: "monday", name: "Monday", icon: TrendingUp, role: "Revenue",
      prompt: "Get me Monday's revenue report: new leads this week, conversion rate, partner referrals, and total pipeline value." },
    { id: "sentinel", name: "Sentinel", icon: Shield, role: "Security",
      prompt: "Get me Sentinel's security report: system status, data access audit, compliance flags, and any security concerns." },
    { id: "saturday", name: "Saturday", icon: Gavel, role: "Strategy",
      prompt: "Get me Saturday's strategy brief: market opportunities, expansion readiness, and competitive landscape for judgment recovery." },
    { id: "tuesday", name: "Tuesday", icon: Users, role: "Marketing",
      prompt: "Get me Tuesday's marketing report: content performance, lead sources, SEO status, and demand generation activity." },
    { id: "bi", name: "BI", icon: TrendingUp, role: "Analytics",
      prompt: "Get me BI's analytics report: key KPIs, trends, anomalies, and forecast changes." },
  ];

  const ActionCard = ({ label, count, icon: Icon, color, href, urgent = false }: any) => (
    <div className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer hover:bg-muted/50 transition-colors ${urgent && count > 0 ? "border-amber-300 bg-amber-50" : ""}`}
      onClick={() => navigate(href)}>
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1">
        <p className="text-sm font-medium">{label}</p>
      </div>
      <div className="flex items-center gap-1">
        {count > 0 && <Badge variant={urgent ? "destructive" : "secondary"} className="text-xs">{count}</Badge>}
        <ArrowRight className="h-3 w-3 text-muted-foreground" />
      </div>
    </div>
  );

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Command Center</h1>
            <p className="text-muted-foreground">Great Lakes Recovery Services — {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={securityOk ? "default" : "destructive"} className="gap-1">
              <Shield className="h-3 w-3" /> {securityOk ? "Systems Secure" : "Check Systems"}
            </Badge>
            <Button variant="outline" size="sm" onClick={() => { fetchCounts(); fetchSecurity(); }}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* LEFT COLUMN: Key Metrics + Action Items */}
          <div className="lg:col-span-2 space-y-6">
            {/* Key Numbers */}
            {counts && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Card><CardContent className="pt-4 pb-3">
                  <span className="text-xs text-muted-foreground">Pipeline Value</span>
                  <div className="text-xl font-bold">${counts.pipelineValue.toLocaleString()}</div>
                  <span className="text-[10px] text-muted-foreground">{counts.activeCases} active cases</span>
                </CardContent></Card>
                <Card><CardContent className="pt-4 pb-3">
                  <span className="text-xs text-green-600">This Week</span>
                  <div className="text-xl font-bold text-green-600">${counts.paymentsAmountWeek.toLocaleString()}</div>
                  <span className="text-[10px] text-muted-foreground">{counts.paymentsThisWeek} payments</span>
                </CardContent></Card>
                <Card><CardContent className="pt-4 pb-3">
                  <span className="text-xs text-blue-600">Enforcement</span>
                  <div className="text-xl font-bold text-blue-600">{counts.enforcementActive}</div>
                  <span className="text-[10px] text-muted-foreground">active actions</span>
                </CardContent></Card>
                <Card><CardContent className="pt-4 pb-3">
                  <span className="text-xs text-amber-600">Needs Attention</span>
                  <div className="text-xl font-bold text-amber-600">{counts.leadsNew + counts.casesPendingReview + counts.contractsPending + counts.acknowledgmentsPending}</div>
                  <span className="text-[10px] text-muted-foreground">items waiting</span>
                </CardContent></Card>
              </div>
            )}

            {/* Department Status Strip — Visual triggers */}
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Bot className="h-4 w-4" /> Department Reports
                  </CardTitle>
                  <Button size="sm" onClick={() => requestReport("daily_brief",
                    "Give me a full daily briefing: pipeline status from PMO, financial summary from Friday, revenue from Monday, security from Sentinel, and any alerts or issues across all departments."
                  )}>
                    Daily Brief
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2">
                  {DEPARTMENTS.map(dept => {
                    const Icon = dept.icon;
                    return (
                      <button key={dept.id}
                        onClick={() => requestReport(dept.id, dept.prompt)}
                        className="flex flex-col items-center gap-1 p-2 rounded-lg border hover:bg-muted/50 hover:border-primary/30 transition-colors text-center"
                        disabled={chatLoading}>
                        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                          <Icon className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <span className="text-xs font-medium">{dept.name}</span>
                        <span className="text-[10px] text-muted-foreground">{dept.role}</span>
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Action Items — Things Needing Your Attention */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Bell className="h-4 w-4" /> Needs Your Attention
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <ActionCard label="New leads to review" count={counts?.leadsNew || 0} icon={Inbox} color="bg-blue-100 text-blue-700" href="/admin/intake" urgent />
                <ActionCard label="Cases pending review" count={counts?.casesPendingReview || 0} icon={FileText} color="bg-amber-100 text-amber-700" href="/admin/case-workflow" urgent />
                <ActionCard label="Contracts awaiting signature" count={counts?.contractsPending || 0} icon={FileText} color="bg-purple-100 text-purple-700" href="/admin/case-workflow" />
                <ActionCard label="Acknowledgments pending" count={counts?.acknowledgmentsPending || 0} icon={CheckCircle} color="bg-teal-100 text-teal-700" href="/admin/case-workflow" />
                <ActionCard label="Payments to distribute" count={0} icon={DollarSign} color="bg-green-100 text-green-700" href="/admin/payment-center" />
                <ActionCard label="Upcoming renewals" count={counts?.renewalsDueSoon || 0} icon={Clock} color="bg-red-100 text-red-700" href="/admin/renewals" />

                {/* Deadline Alerts from Enforcement Engine */}
                {deadlineAlerts.length > 0 && (
                  <div className="mt-3 pt-3 border-t space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground">Enforcement Deadlines</p>
                    {deadlineAlerts.slice(0, 3).map((alert: any, i: number) => (
                      <div key={i} className={`flex items-center justify-between p-2 rounded text-xs cursor-pointer hover:bg-muted/50 ${
                        alert.severity === 'urgent' ? 'bg-red-50 text-red-800 border border-red-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`} onClick={() => navigate(`/admin/cases/${alert.case_id}`)}>
                        <span className="flex-1 truncate">{alert.message}</span>
                        <ArrowRight className="h-3 w-3 shrink-0 ml-1" />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              <Button variant="outline" className="h-auto py-3 flex-col gap-1" onClick={() => navigate("/admin/manual-payment")}>
                <DollarSign className="h-4 w-4" /><span className="text-xs">Record Payment</span>
              </Button>
              <Button variant="outline" className="h-auto py-3 flex-col gap-1" onClick={() => navigate("/admin/intake")}>
                <Inbox className="h-4 w-4" /><span className="text-xs">Review Lead</span>
              </Button>
              <Button variant="outline" className="h-auto py-3 flex-col gap-1" onClick={() => navigate("/admin/client-directory")}>
                <Users className="h-4 w-4" /><span className="text-xs">Client Directory</span>
              </Button>
              <Button variant="outline" className="h-auto py-3 flex-col gap-1" onClick={() => navigate("/admin/enforcement")}>
                <Gavel className="h-4 w-4" /><span className="text-xs">Enforcement</span>
              </Button>
            </div>

            {/* System & Security Status */}
            {agentStatus && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2"><Shield className="h-4 w-4" /> System Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${agentStatus.gateway === "online" ? "bg-green-500" : "bg-red-500"}`} />
                      <span>Agent Gateway: {agentStatus.gateway}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${agentStatus.bridge === "online" ? "bg-green-500" : "bg-red-500"}`} />
                      <span>Bridge: {agentStatus.bridge}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-3 w-3 text-muted-foreground" />
                      <span>AI Budget: ${agentStatus.budget?.monthly_spend?.toFixed(2) || "0"} / ${agentStatus.budget?.monthly_hard_cap || 250}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Bot className="h-3 w-3 text-muted-foreground" />
                      <span>Policy: {agentStatus.budget?.policy_state || "normal"}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* RIGHT COLUMN: Wednesday Chat */}
          <div className="space-y-4">
            <Card className="h-[600px] flex flex-col">
              <CardHeader className="pb-2 shrink-0">
                <CardTitle className="text-base flex items-center gap-2">
                  <Bot className="h-5 w-5 text-primary" /> Wednesday
                </CardTitle>
                <p className="text-xs text-muted-foreground">Ask about cases, operations, or get a briefing</p>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col overflow-hidden p-3">
                {/* Messages */}
                <div className="flex-1 overflow-y-auto space-y-3 mb-3">
                  {chatMessages.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      <Bot className="h-8 w-8 mx-auto mb-2 opacity-30" />
                      <p className="text-sm mb-3">Try asking:</p>
                      <div className="space-y-1">
                        {["What needs my attention today?", "How many active cases do we have?", "What's our enforcement status?"].map(q => (
                          <button key={q} className="block w-full text-xs text-left px-3 py-1.5 rounded border hover:bg-muted/50"
                            onClick={() => { setChatInput(q); }}>
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {chatMessages.map((msg, i) => (
                    <div key={i} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                      {msg.role === "assistant" && <Bot className="h-5 w-5 text-primary shrink-0 mt-1" />}
                      <div className={`max-w-[85%] px-3 py-2 rounded-lg text-sm ${
                        msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
                      }`}>
                        {msg.text.split('\n').map((line, j) => {
                          if (line.startsWith('**') && line.endsWith('**')) return <p key={j} className="font-semibold">{line.slice(2, -2)}</p>;
                          if (line.startsWith('- ')) return <p key={j} className="pl-2">· {line.slice(2)}</p>;
                          if (line.trim() === '') return <br key={j} />;
                          return <p key={j}>{line}</p>;
                        })}
                      </div>
                    </div>
                  ))}
                  {chatLoading && (
                    <div className="flex gap-2">
                      <Bot className="h-5 w-5 text-primary shrink-0 animate-pulse" />
                      <div className="bg-muted px-3 py-2 rounded-lg"><Loader2 className="h-4 w-4 animate-spin" /></div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Input */}
                <form onSubmit={(e) => { e.preventDefault(); sendToWednesday(); }} className="flex gap-2 shrink-0">
                  <Input value={chatInput} onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask Wednesday..." className="text-sm" disabled={chatLoading} />
                  <Button type="submit" size="sm" disabled={chatLoading || !chatInput.trim()}>
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
