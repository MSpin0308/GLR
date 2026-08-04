import { useState, useEffect } from "react";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { 
  Shield, Key, Monitor, Globe, AlertTriangle, Users, Clock, 
  RefreshCw, Trash2, Plus, CheckCircle, XCircle, Eye, Loader2
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { formatDistanceToNow, format } from "date-fns";

interface ActiveSession {
  id: string;
  user_id: string;
  ip_address: string | null;
  user_agent: string | null;
  last_activity_at: string | null;
  created_at: string | null;
  expires_at: string;
  device_info: { browser?: string; mobile?: boolean } | null;
  profiles?: { full_name: string | null; email: string | null } | null;
}

interface LoginAttempt {
  id: string;
  email: string;
  ip_address: string | null;
  success: boolean;
  failure_reason: string | null;
  created_at: string;
}

interface SecurityAlert {
  id: string;
  alert_type: string;
  severity: string;
  title: string;
  description: string | null;
  user_id: string | null;
  ip_address: string | null;
  created_at: string;
  acknowledged_at: string | null;
}

interface IpAllowlistEntry {
  id: string;
  ip_address: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

interface MfaUser {
  user_id: string;
  is_enabled: boolean;
  verified_at: string | null;
  profiles?: { full_name: string | null; email: string | null } | null;
}

const SecurityCenter = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");

  // Data states
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [loginAttempts, setLoginAttempts] = useState<LoginAttempt[]>([]);
  const [alerts, setAlerts] = useState<SecurityAlert[]>([]);
  const [ipAllowlist, setIpAllowlist] = useState<IpAllowlistEntry[]>([]);
  const [mfaUsers, setMfaUsers] = useState<MfaUser[]>([]);
  const [ipAllowlistEnabled, setIpAllowlistEnabled] = useState(false);

  // Form states
  const [newIp, setNewIp] = useState("");
  const [newIpDescription, setNewIpDescription] = useState("");
  const [addingIp, setAddingIp] = useState(false);

  // Stats
  const [stats, setStats] = useState({
    activeSessions: 0,
    failedLogins24h: 0,
    mfaEnabledUsers: 0,
    unresolvedAlerts: 0,
  });

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    await Promise.all([
      loadSessions(),
      loadLoginAttempts(),
      loadAlerts(),
      loadIpAllowlist(),
      loadMfaUsers(),
      loadStats(),
    ]);
    setLoading(false);
  };

  const loadSessions = async () => {
    const { data, error } = await supabase
      .from("active_sessions")
      .select("*")
      .order("last_activity_at", { ascending: false });

    if (!error && data) {
      // Fetch profiles for each unique user_id
      const userIds = [...new Set(data.map(s => s.user_id))];
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", userIds);

      const profilesMap = new Map(
        profilesData?.map(p => [p.id, { full_name: p.full_name, email: p.email }]) || []
      );

      const sessionsWithProfiles = data.map(session => ({
        ...session,
        device_info: session.device_info as { browser?: string; mobile?: boolean } | null,
        profiles: profilesMap.get(session.user_id) || null,
      }));

      setSessions(sessionsWithProfiles);
    }
  };

  const loadLoginAttempts = async () => {
    const { data, error } = await supabase
      .from("login_attempts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (!error && data) {
      setLoginAttempts(data);
    }
  };

  const loadAlerts = async () => {
    const { data, error } = await supabase
      .from("security_alerts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (!error && data) {
      setAlerts(data);
    }
  };

  const loadIpAllowlist = async () => {
    const { data: allowlistData } = await supabase
      .from("ip_allowlist")
      .select("*")
      .order("created_at", { ascending: false });

    if (allowlistData) {
      // Cast ip_address to string since it comes as inet type
      const formattedData = allowlistData.map(entry => ({
        ...entry,
        ip_address: String(entry.ip_address),
      }));
      setIpAllowlist(formattedData);
    }

    // Check if allowlist is enabled
    const { data: settingData } = await supabase
      .from("security_settings")
      .select("setting_value")
      .eq("setting_key", "ip_allowlist_enabled")
      .single();

    if (settingData?.setting_value) {
      const value = settingData.setting_value as { enabled?: boolean };
      setIpAllowlistEnabled(value.enabled || false);
    }
  };

  const loadMfaUsers = async () => {
    const { data, error } = await supabase
      .from("mfa_secrets")
      .select("user_id, is_enabled, verified_at");

    if (!error && data) {
      // Fetch profiles for each user
      const userIds = data.map(m => m.user_id);
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", userIds);

      const profilesMap = new Map(
        profilesData?.map(p => [p.id, { full_name: p.full_name, email: p.email }]) || []
      );

      const mfaWithProfiles = data.map(mfa => ({
        ...mfa,
        profiles: profilesMap.get(mfa.user_id) || null,
      }));

      setMfaUsers(mfaWithProfiles);
    }
  };

  const loadStats = async () => {
    // Active sessions count
    const { count: sessionCount } = await supabase
      .from("active_sessions")
      .select("*", { count: "exact", head: true });

    // Failed logins in last 24h
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count: failedCount } = await supabase
      .from("login_attempts")
      .select("*", { count: "exact", head: true })
      .eq("success", false)
      .gte("created_at", yesterday);

    // MFA enabled users
    const { count: mfaCount } = await supabase
      .from("mfa_secrets")
      .select("*", { count: "exact", head: true })
      .eq("is_enabled", true);

    // Unresolved alerts
    const { count: alertCount } = await supabase
      .from("security_alerts")
      .select("*", { count: "exact", head: true })
      .is("acknowledged_at", null);

    setStats({
      activeSessions: sessionCount || 0,
      failedLogins24h: failedCount || 0,
      mfaEnabledUsers: mfaCount || 0,
      unresolvedAlerts: alertCount || 0,
    });
  };

  const terminateSession = async (sessionId: string) => {
    const { error } = await supabase
      .from("active_sessions")
      .delete()
      .eq("id", sessionId);

    if (error) {
      toast.error("Failed to terminate session");
    } else {
      toast.success("Session terminated");
      loadSessions();
      loadStats();
    }
  };

  const acknowledgeAlert = async (alertId: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    
    const { error } = await supabase
      .from("security_alerts")
      .update({ 
        acknowledged_at: new Date().toISOString(),
        acknowledged_by: user?.id 
      })
      .eq("id", alertId);

    if (error) {
      toast.error("Failed to acknowledge alert");
    } else {
      toast.success("Alert acknowledged");
      loadAlerts();
      loadStats();
    }
  };

  const addIpToAllowlist = async () => {
    if (!newIp) {
      toast.error("Please enter an IP address");
      return;
    }

    setAddingIp(true);
    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await supabase
      .from("ip_allowlist")
      .insert({
        ip_address: newIp,
        description: newIpDescription || null,
        created_by: user?.id,
      });

    if (error) {
      if (error.code === "23505") {
        toast.error("IP address already in allowlist");
      } else {
        toast.error("Failed to add IP address");
      }
    } else {
      toast.success("IP address added to allowlist");
      setNewIp("");
      setNewIpDescription("");
      loadIpAllowlist();
    }
    setAddingIp(false);
  };

  const removeIpFromAllowlist = async (ipId: string) => {
    const { error } = await supabase
      .from("ip_allowlist")
      .delete()
      .eq("id", ipId);

    if (error) {
      toast.error("Failed to remove IP address");
    } else {
      toast.success("IP address removed from allowlist");
      loadIpAllowlist();
    }
  };

  const toggleIpAllowlistEnabled = async (enabled: boolean) => {
    const { data: { user } } = await supabase.auth.getUser();

    // Check if setting exists
    const { data: existing } = await supabase
      .from("security_settings")
      .select("id")
      .eq("setting_key", "ip_allowlist_enabled")
      .single();

    if (existing) {
      await supabase
        .from("security_settings")
        .update({ 
          setting_value: { enabled },
          updated_at: new Date().toISOString(),
          updated_by: user?.id,
        })
        .eq("setting_key", "ip_allowlist_enabled");
    } else {
      await supabase
        .from("security_settings")
        .insert({
          setting_key: "ip_allowlist_enabled",
          setting_value: { enabled },
          description: "Enable IP allowlist for admin access",
          updated_by: user?.id,
        });
    }

    setIpAllowlistEnabled(enabled);
    toast.success(`IP allowlist ${enabled ? "enabled" : "disabled"}`);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical": return "bg-red-500";
      case "high": return "bg-orange-500";
      case "medium": return "bg-yellow-500";
      case "low": return "bg-blue-500";
      default: return "bg-muted";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex bg-background">
        <DashboardSidebar userRole="admin" onCollapsedChange={setSidebarCollapsed} />
        <main className={`flex-1 transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-64"} p-6`}>
          <div className="flex items-center justify-center h-full">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-background">
      <DashboardSidebar userRole="admin" onCollapsedChange={setSidebarCollapsed} />
      
      <main className={`flex-1 transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-64"} p-6`}>
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-2">
                <Shield className="h-8 w-8 text-primary" />
                Security Center
              </h1>
              <p className="text-muted-foreground mt-1">
                Monitor and manage security settings, sessions, and alerts
              </p>
            </div>
            <Button onClick={loadAllData} variant="outline" className="gap-2">
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-6">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="sessions">Sessions</TabsTrigger>
              <TabsTrigger value="logins">Login History</TabsTrigger>
              <TabsTrigger value="ip-allowlist">IP Allowlist</TabsTrigger>
              <TabsTrigger value="mfa">MFA Status</TabsTrigger>
              <TabsTrigger value="alerts">Alerts</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6">
              <div className="grid gap-4 md:grid-cols-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium">Active Sessions</CardTitle>
                    <Monitor className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stats.activeSessions}</div>
                    <p className="text-xs text-muted-foreground">Currently logged in users</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium">Failed Logins (24h)</CardTitle>
                    <XCircle className="h-4 w-4 text-destructive" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stats.failedLogins24h}</div>
                    <p className="text-xs text-muted-foreground">In the last 24 hours</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium">MFA Enabled</CardTitle>
                    <Key className="h-4 w-4 text-green-500" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stats.mfaEnabledUsers}</div>
                    <p className="text-xs text-muted-foreground">Users with 2FA active</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium">Unresolved Alerts</CardTitle>
                    <AlertTriangle className="h-4 w-4 text-yellow-500" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stats.unresolvedAlerts}</div>
                    <p className="text-xs text-muted-foreground">Pending review</p>
                  </CardContent>
                </Card>
              </div>

              {/* Recent Alerts */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Security Alerts</CardTitle>
                  <CardDescription>Latest security events requiring attention</CardDescription>
                </CardHeader>
                <CardContent>
                  {alerts.filter(a => !a.acknowledged_at).slice(0, 5).length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <CheckCircle className="h-12 w-12 mx-auto mb-2 text-green-500" />
                      <p>No unresolved security alerts</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {alerts.filter(a => !a.acknowledged_at).slice(0, 5).map((alert) => (
                        <Alert key={alert.id} variant={alert.severity === "critical" || alert.severity === "high" ? "destructive" : "default"}>
                          <AlertTriangle className="h-4 w-4" />
                          <AlertTitle className="flex items-center gap-2">
                            {alert.title}
                            <Badge className={getSeverityColor(alert.severity)}>{alert.severity}</Badge>
                          </AlertTitle>
                          <AlertDescription className="flex items-center justify-between">
                            <span>{alert.description}</span>
                            <Button size="sm" variant="outline" onClick={() => acknowledgeAlert(alert.id)}>
                              Acknowledge
                            </Button>
                          </AlertDescription>
                        </Alert>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Sessions Tab */}
            <TabsContent value="sessions">
              <Card>
                <CardHeader>
                  <CardTitle>Active Sessions</CardTitle>
                  <CardDescription>All currently active user sessions</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>User</TableHead>
                        <TableHead>IP Address</TableHead>
                        <TableHead>Device</TableHead>
                        <TableHead>Last Activity</TableHead>
                        <TableHead>Expires</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sessions.map((session) => (
                        <TableRow key={session.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{session?.profiles?.full_name || "Unknown"}</div>
                              <div className="text-sm text-muted-foreground">{session?.profiles?.email}</div>
                            </div>
                          </TableCell>
                          <TableCell>{session.ip_address || "Unknown"}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Monitor className="h-4 w-4" />
                              {session.device_info?.browser || "Unknown"}
                              {session.device_info?.mobile && <Badge variant="secondary">Mobile</Badge>}
                            </div>
                          </TableCell>
                          <TableCell>
                            {session.last_activity_at 
                              ? formatDistanceToNow(new Date(session.last_activity_at), { addSuffix: true })
                              : "Unknown"
                            }
                          </TableCell>
                          <TableCell>
                            {format(new Date(session.expires_at || Date.now()), "MMM d, h:mm a")}
                          </TableCell>
                          <TableCell>
                            <Button 
                              size="sm" 
                              variant="destructive"
                              onClick={() => terminateSession(session.id)}
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Terminate
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {sessions.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                            No active sessions found
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Login History Tab */}
            <TabsContent value="logins">
              <Card>
                <CardHeader>
                  <CardTitle>Login Attempt History</CardTitle>
                  <CardDescription>Recent login attempts (last 100)</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Email</TableHead>
                        <TableHead>IP Address</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Failure Reason</TableHead>
                        <TableHead>Time</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loginAttempts.map((attempt) => (
                        <TableRow key={attempt.id}>
                          <TableCell className="font-medium">{attempt.email}</TableCell>
                          <TableCell>{attempt.ip_address || "Unknown"}</TableCell>
                          <TableCell>
                            {attempt.success ? (
                              <Badge className="bg-green-500">Success</Badge>
                            ) : (
                              <Badge variant="destructive">Failed</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {attempt.failure_reason || "-"}
                          </TableCell>
                          <TableCell>
                            {formatDistanceToNow(new Date(attempt.created_at), { addSuffix: true })}
                          </TableCell>
                        </TableRow>
                      ))}
                      {loginAttempts.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                            No login attempts recorded
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* IP Allowlist Tab */}
            <TabsContent value="ip-allowlist" className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>IP Allowlist Settings</CardTitle>
                      <CardDescription>Restrict admin access to specific IP addresses</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Label htmlFor="ip-enabled">Enable IP Allowlist</Label>
                      <Switch 
                        id="ip-enabled"
                        checked={ipAllowlistEnabled}
                        onCheckedChange={toggleIpAllowlistEnabled}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {!ipAllowlistEnabled && (
                    <Alert>
                      <Globe className="h-4 w-4" />
                      <AlertTitle>IP Allowlist Disabled</AlertTitle>
                      <AlertDescription>
                        All IP addresses can access admin features. Enable the allowlist to restrict access.
                      </AlertDescription>
                    </Alert>
                  )}

                  {/* Add IP Form */}
                  <div className="flex gap-4 items-end">
                    <div className="flex-1">
                      <Label htmlFor="new-ip">IP Address</Label>
                      <Input 
                        id="new-ip"
                        placeholder="192.168.1.1"
                        value={newIp}
                        onChange={(e) => setNewIp(e.target.value)}
                      />
                    </div>
                    <div className="flex-1">
                      <Label htmlFor="ip-desc">Description (optional)</Label>
                      <Input 
                        id="ip-desc"
                        placeholder="Office network"
                        value={newIpDescription}
                        onChange={(e) => setNewIpDescription(e.target.value)}
                      />
                    </div>
                    <Button onClick={addIpToAllowlist} disabled={addingIp}>
                      {addingIp ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Plus className="h-4 w-4 mr-1" />}
                      Add IP
                    </Button>
                  </div>

                  {/* IP List */}
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>IP Address</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Added</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ipAllowlist.map((entry) => (
                        <TableRow key={entry.id}>
                          <TableCell className="font-mono">{entry.ip_address}</TableCell>
                          <TableCell>{entry.description || "-"}</TableCell>
                          <TableCell>
                            {entry.is_active ? (
                              <Badge className="bg-green-500">Active</Badge>
                            ) : (
                              <Badge variant="secondary">Inactive</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {formatDistanceToNow(new Date(entry.created_at), { addSuffix: true })}
                          </TableCell>
                          <TableCell>
                            <Button 
                              size="sm" 
                              variant="destructive"
                              onClick={() => removeIpFromAllowlist(entry.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {ipAllowlist.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                            No IP addresses in allowlist
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* MFA Status Tab */}
            <TabsContent value="mfa">
              <Card>
                <CardHeader>
                  <CardTitle>MFA Status</CardTitle>
                  <CardDescription>Two-factor authentication status for all users</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>User</TableHead>
                        <TableHead>MFA Status</TableHead>
                        <TableHead>Verified At</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {mfaUsers.map((user) => (
                        <TableRow key={user.user_id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{user.profiles?.full_name || "Unknown"}</div>
                              <div className="text-sm text-muted-foreground">{user.profiles?.email}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            {user.is_enabled ? (
                              <Badge className="bg-green-500">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Enabled
                              </Badge>
                            ) : (
                              <Badge variant="secondary">
                                <XCircle className="h-3 w-3 mr-1" />
                                Not Enabled
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {user.verified_at 
                              ? format(new Date(user.verified_at), "MMM d, yyyy h:mm a")
                              : "-"
                            }
                          </TableCell>
                        </TableRow>
                      ))}
                      {mfaUsers.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={3} className="text-center py-8 text-muted-foreground">
                            No MFA records found
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Alerts Tab */}
            <TabsContent value="alerts">
              <Card>
                <CardHeader>
                  <CardTitle>Security Alerts</CardTitle>
                  <CardDescription>All security alerts and events</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Alert</TableHead>
                        <TableHead>Severity</TableHead>
                        <TableHead>IP Address</TableHead>
                        <TableHead>Time</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {alerts.map((alert) => (
                        <TableRow key={alert.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{alert.title}</div>
                              <div className="text-sm text-muted-foreground">{alert.description}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className={getSeverityColor(alert.severity)}>
                              {alert.severity}
                            </Badge>
                          </TableCell>
                          <TableCell>{alert.ip_address || "-"}</TableCell>
                          <TableCell>
                            {formatDistanceToNow(new Date(alert.created_at), { addSuffix: true })}
                          </TableCell>
                          <TableCell>
                            {alert.acknowledged_at ? (
                              <Badge variant="secondary">Acknowledged</Badge>
                            ) : (
                              <Badge variant="destructive">Pending</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {!alert.acknowledged_at && (
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => acknowledgeAlert(alert.id)}
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                Acknowledge
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                      {alerts.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                            No security alerts recorded
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
};

export default SecurityCenter;
