import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { 
  LayoutDashboard, FileText, Settings, LogOut, ChevronLeft, ChevronRight,
  Users, DollarSign, Building, Receipt, Upload, Stamp, Search, Target,
  Mail, Inbox, BookOpen, TrendingUp, Shield, Award,
  BarChart3, PieChart, ChevronDown, Gavel, Cog, FileCheck, BookUser,
  Key, CheckCircle, Send, Link as LinkIcon, PlayCircle, Percent,
  Eye, Newspaper, Database, Clock, FolderOpen, Palette, Wrench, AlertCircle, AlertTriangle, Archive,
  Bot, GitFork, Gauge, Activity, ClipboardList
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { NotificationCenter } from "@/components/NotificationCenter";
import { useSidebarBadges } from "@/hooks/useSidebarBadges";
import { usePartnerStatus } from "@/hooks/usePartnerStatus";
import { useApplicationStatus } from "@/hooks/useApplicationStatus";
import { BecomePartnerDialog } from "@/components/creditor/BecomePartnerDialog";
import { WithdrawApplicationDialog } from "@/components/creditor/WithdrawApplicationDialog";
import { RejectionReasonDialog } from "@/components/creditor/RejectionReasonDialog";
import { formatDistanceToNow } from "date-fns";

interface NavItem {
  title: string;
  href: string;
  icon: React.ElementType;
  badgeKey?: keyof ReturnType<typeof useSidebarBadges>['data'];
}

interface NavGroup {
  title: string;
  icon: React.ElementType;
  items: NavItem[];
  defaultOpen?: boolean;
}

interface DashboardSidebarProps {
  userRole: "admin" | "creditor" | "debtor";
  onCollapsedChange?: (collapsed: boolean) => void;
}

const adminNavGroups: NavGroup[] = [
  {
    title: "Overview",
    icon: LayoutDashboard,
    defaultOpen: true,
    items: [
      { title: "Command Center", href: "/admin", icon: LayoutDashboard },
    ]
  },
  {
    title: "Intake & Onboarding",
    icon: Inbox,
    defaultOpen: true,
    items: [
      { title: "Lead Intake Hub", href: "/admin/intake-hub", icon: Inbox, badgeKey: "leadsInbox" },
      { title: "New Client Intake", href: "/admin/new-clients", icon: Users, badgeKey: "newClientsQueue" },
    ]
  },
  {
    title: "Partner Program",
    icon: Award,
    items: [
      { title: "Partner Intake", href: "/admin/partner-intake", icon: Award, badgeKey: "partnerIntake" },
      { title: "Partner Directory", href: "/admin/partner-management", icon: Users },
    ]
  },
  {
    title: "Case Processing",
    icon: ClipboardList,
    defaultOpen: true,
    items: [
      { title: "Case Workflow", href: "/admin/onboarding-pipeline", icon: PlayCircle, badgeKey: "onboardingPipeline" },
      { title: "Archive Center", href: "/admin/archived-clients", icon: Archive, badgeKey: "pendingReReview" },
      { title: "Notarization Settings", href: "/admin/notarization-settings", icon: Settings },
    ]
  },
  {
    title: "Clients & Cases",
    icon: Building,
    items: [
      { title: "Client Directory", href: "/admin/client-directory", icon: Building },
      { title: "Bankruptcy Cases", href: "/admin/bankruptcy-cases", icon: AlertTriangle },
      { title: "Debtor Conflicts", href: "/admin/debtor-conflicts", icon: Users },
    ]
  },
  {
    title: "Operations & Enforcement",
    icon: Target,
    items: [
      { title: "Enforcement Dashboard", href: "/admin/enforcement", icon: Shield },
      { title: "Research Queue", href: "/admin/research-queue", icon: Database },
      { title: "Correspondence", href: "/admin/letter-campaigns", icon: Send },
      { title: "Service Tracking", href: "/admin/service-status", icon: FileCheck },
      { title: "Renewal Tracker", href: "/admin/renewals", icon: Clock },
      { title: "Rolodex", href: "/admin/rolodex", icon: BookUser },
    ]
  },
  {
    title: "Financials",
    icon: DollarSign,
    items: [
      { title: "Payment Center", href: "/admin/payment-center", icon: DollarSign },
      { title: "Cost Catalog", href: "/admin/cost-catalog", icon: Receipt },
      { title: "Commissions & Pricing", href: "/admin/pricing-management", icon: Percent },
      { title: "Client Profitability", href: "/admin/client-profitability", icon: TrendingUp },
    ]
  },
  {
    title: "Analytics",
    icon: BarChart3,
    items: [
      { title: "Marketing & Leads", href: "/admin/marketing", icon: TrendingUp },
      { title: "Enforcement Analytics", href: "/admin/reports/enforcement", icon: Shield },
    ]
  },
  {
    title: "System",
    icon: Cog,
    items: [
      { title: "View as Client", href: "/creditor", icon: Eye },
      { title: "Templates", href: "/admin/templates", icon: FileText },
      { title: "Blog & Content", href: "/admin/blog", icon: Newspaper },
      { title: "Business Settings", href: "/admin/business-settings", icon: Settings },
      { title: "Security & Audit", href: "/admin/security", icon: Shield },
      { title: "API Settings", href: "/admin/api-settings", icon: Key },
    ]
  },
  {
    title: "AI Agents",
    icon: Bot,
    items: [
      { title: "Agent Hub", href: "/admin/agents", icon: Bot },
      { title: "Agent APIs", href: "/admin/agent-apis", icon: Key },
      { title: "Cron Jobs", href: "/admin/cron-jobs", icon: Clock },
      { title: "Agent Costs", href: "/admin/agent-costs", icon: Gauge },
      { title: "System Health", href: "/admin/system-health", icon: Activity },
    ]
  },
];

const creditorNavItems: NavItem[] = [
  { title: "Dashboard", href: "/creditor", icon: LayoutDashboard },
  { title: "My Cases", href: "/creditor/cases", icon: FileText },
  { title: "Dashboard", href: "/creditor", icon: LayoutDashboard },
  { title: "My Cases", href: "/creditor/cases", icon: FileText },
  { title: "Submit Case", href: "/creditor/cases/new", icon: Upload },
  { title: "Submit Batch", href: "/creditor/batch-submit", icon: FolderOpen },
  { title: "Submission History", href: "/creditor/batch-history", icon: Clock },
  { title: "My Contracts", href: "/creditor/contracts", icon: Shield, badgeKey: "pendingContracts" as any },
  { title: "Acknowledgments", href: "/creditor/acknowledgments", icon: Stamp, badgeKey: "pendingAcknowledgments" },
  { title: "Payouts", href: "/creditor/payouts", icon: DollarSign },
  { title: "Invite Team", href: "/creditor/invite-member", icon: Users },
  { title: "Settings", href: "/creditor/settings", icon: Settings },
];

const partnerNavItems: NavItem[] = [
  { title: "Referral Dashboard", href: "/creditor/referrals", icon: Users },
  { title: "White Label", href: "/creditor/organization-settings", icon: Palette },
  { title: "Industry Tools", href: "/creditor/industry-tools", icon: Wrench },
];

const debtorNavItems: NavItem[] = [
  { title: "Case Status", href: "/debtor", icon: LayoutDashboard },
  { title: "Make Payment", href: "/debtor/pay", icon: DollarSign },
  { title: "Payment History", href: "/debtor/payments", icon: Receipt },
  { title: "Verify Case", href: "/debtor/verify", icon: Shield },
];

export function DashboardSidebar({ userRole, onCollapsedChange }: DashboardSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showPartnerDialog, setShowPartnerDialog] = useState(false);
  const [showWithdrawDialog, setShowWithdrawDialog] = useState(false);
  const [showRejectionDialog, setShowRejectionDialog] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const saved = localStorage.getItem('sidebar-groups');
    if (saved) {
      return JSON.parse(saved);
    }
    const defaults: Record<string, boolean> = {};
    adminNavGroups.forEach(group => {
      defaults[group.title] = group.defaultOpen ?? false;
    });
    return defaults;
  });
  const { isPartner, industryType, partnerType } = usePartnerStatus();
  const { status: appStatus, loading: appLoading, applicationId, submittedAt, rejectionDetails, refresh: refreshAppStatus } = useApplicationStatus();
  
  const location = useLocation();
  const navigate = useNavigate();
  const { data: badges } = useSidebarBadges();

  const navItems = userRole === "creditor" 
    ? creditorNavItems 
    : userRole === "debtor" 
    ? debtorNavItems 
    : null;

  useEffect(() => {
    localStorage.setItem('sidebar-groups', JSON.stringify(openGroups));
  }, [openGroups]);

  useEffect(() => {
    onCollapsedChange?.(collapsed);
  }, [collapsed, onCollapsedChange]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  const isActive = (href: string) => {
    if (href === `/${userRole}`) {
      return location.pathname === href;
    }
    // Exact match OR starts with href + "/" to prevent /admin/intake from matching /admin/intake-hub
    return location.pathname === href || location.pathname.startsWith(href + "/");
  };

  const toggleGroup = (groupTitle: string) => {
    setOpenGroups(prev => ({
      ...prev,
      [groupTitle]: !prev[groupTitle]
    }));
  };

  const isGroupActive = (items: NavItem[]) => {
    return items.some(item => isActive(item.href));
  };

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setMobileOpen(!mobileOpen)}
        className="fixed top-4 left-4 z-50 lg:hidden"
      >
        {mobileOpen ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
      </Button>

      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={cn(
          "fixed left-0 top-0 h-screen bg-card border-r border-border transition-all duration-300 flex flex-col z-50",
          "hidden lg:flex",
          collapsed ? "w-16" : "w-64",
          mobileOpen && "flex translate-x-0",
          !mobileOpen && "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-border">
          {!collapsed && (
            <Link to={`/${userRole}`} className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center">
                <DollarSign className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="font-bold text-lg">JRP</span>
            </Link>
          )}
          {!collapsed && userRole === "creditor" && <NotificationCenter />}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCollapsed(!collapsed)}
            className="ml-auto"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-2">
          {userRole === "admin" ? (
            <div className="space-y-2">
              <Link
                to="/admin"
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                  isActive("/admin") && location.pathname === "/admin"
                    ? "bg-primary text-primary-foreground shadow-sm" 
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  collapsed && "justify-center"
                )}
              >
                <LayoutDashboard className={cn("h-5 w-5 shrink-0")} />
                {!collapsed && <span>Dashboard</span>}
              </Link>

              {adminNavGroups.map((group) => {
                const Icon = group.icon;
                const isOpen = openGroups[group.title];
                const hasActiveItem = isGroupActive(group.items);
                
                return (
                  <Collapsible
                    key={group.title}
                    open={isOpen}
                    onOpenChange={() => toggleGroup(group.title)}
                  >
                    <CollapsibleTrigger
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all w-full",
                        hasActiveItem
                          ? "bg-accent text-accent-foreground"
                          : "text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground",
                        collapsed && "justify-center"
                      )}
                    >
                      <Icon className="h-5 w-5 shrink-0" />
                      {!collapsed && (
                        <>
                          <span className="flex-1 text-left">{group.title}</span>
                          <ChevronDown
                            className={cn(
                              "h-4 w-4 transition-transform",
                              isOpen && "rotate-180"
                            )}
                          />
                        </>
                      )}
                    </CollapsibleTrigger>
                    
                    {!collapsed && (
                      <CollapsibleContent className="space-y-1 mt-1">
                        {group.items.map((item) => {
                          const ItemIcon = item.icon;
                          const active = isActive(item.href);
                          const badgeCount = item.badgeKey && badges ? badges[item.badgeKey] : 0;
                          
                          return (
                            <Link
                              key={item.href}
                              to={item.href}
                              className={cn(
                                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all ml-6",
                                active 
                                  ? "bg-primary text-primary-foreground shadow-sm" 
                                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                              )}
                            >
                              <ItemIcon className="h-4 w-4 shrink-0" />
                              <span className="flex-1">{item.title}</span>
                              {badgeCount > 0 && (
                                <Badge variant="destructive" className="h-5 min-w-5 px-1.5 text-xs font-semibold">
                                  {badgeCount}
                                </Badge>
                              )}
                            </Link>
                          );
                        })}
                      </CollapsibleContent>
                    )}
                  </Collapsible>
                );
              })}
            </div>
          ) : (
            <div className="space-y-1">
              {navItems?.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                const badgeCount = item.badgeKey && badges ? badges[item.badgeKey] : 0;
                
                // Hide "Submit Case" and "Submit Batch" for referral-only partners
                if (partnerType === 'referral' && 
                    (item.href === '/creditor/cases/new' || 
                     item.href === '/creditor/batch-submit' ||
                     item.href === '/creditor/batch-history')) {
                  return null;
                }
                
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                      active 
                        ? "bg-primary text-primary-foreground shadow-sm" 
                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                      collapsed && "justify-center"
                    )}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    {!collapsed && (
                      <>
                        <span className="flex-1">{item.title}</span>
                        {badgeCount > 0 && (
                          <Badge variant="destructive" className="h-5 min-w-5 px-1.5 text-xs font-semibold">
                            {badgeCount}
                          </Badge>
                        )}
                      </>
                    )}
                  </Link>
                );
              })}
              
              {userRole === "creditor" && isPartner && !collapsed && (partnerType === 'referral' || partnerType === 'both') && (
                <>
                  <div className="px-3 py-2 text-xs font-semibold text-muted-foreground mt-4">
                    Partner Tools
                  </div>
                  {partnerNavItems.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.href);
                    
                    return (
                      <Link
                        key={item.href}
                        to={item.href}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                          active 
                            ? "bg-primary text-primary-foreground shadow-sm" 
                            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                        )}
                      >
                        <Icon className="h-5 w-5 shrink-0" />
                        <span className="flex-1">{item.title}</span>
                      </Link>
                    );
                  })}
                </>
              )}
            </div>
          )}
        </nav>

        {/* Partner Application Status - Dynamic 4 States */}
        {userRole === 'creditor' && !isPartner && !collapsed && !appLoading && (
          <div className="p-4 border-t border-border">
            {appStatus === 'none' && (
              <div className="bg-gradient-to-br from-primary/10 to-accent/10 rounded-lg p-4 border border-primary/20">
                <div className="flex items-start gap-3 mb-3">
                  <Award className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-sm mb-1">Unlock Partner Benefits</h3>
                    <p className="text-xs text-muted-foreground">
                      • Earn referral income<br />
                      • Industry-specific tools<br />
                      • Priority support
                    </p>
                  </div>
                </div>
                <Button size="sm" className="w-full" onClick={() => setShowPartnerDialog(true)}>
                  Become a Partner →
                </Button>
              </div>
            )}

            {appStatus === 'pending' && (
              <div className="bg-accent/10 rounded-lg p-4 border border-border">
                <div className="flex items-start gap-3 mb-3">
                  <Clock className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-sm mb-1">Application Submitted</h3>
                    <p className="text-xs text-muted-foreground mb-2">
                      Status: Under Review
                    </p>
                    {submittedAt && (
                      <p className="text-xs text-muted-foreground">
                        Submitted {formatDistanceToNow(new Date(submittedAt), { addSuffix: true })}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground mt-2">
                      We'll review within 48 hours
                    </p>
                  </div>
                </div>
                <Button size="sm" variant="outline" className="w-full" onClick={() => setShowWithdrawDialog(true)}>
                  Withdraw Application
                </Button>
              </div>
            )}

            {appStatus === 'rejected' && rejectionDetails && (
              <div className="bg-destructive/10 rounded-lg p-4 border border-destructive/20">
                <div className="flex items-start gap-3 mb-3">
                  <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-sm mb-1">Application Status</h3>
                    <p className="text-xs text-muted-foreground">
                      Not approved at this time
                    </p>
                  </div>
                </div>
                <Button size="sm" className="w-full" onClick={() => setShowRejectionDialog(true)}>
                  View Reason & Reapply
                </Button>
              </div>
            )}

            {appStatus === 'withdrawn' && (
              <div className="bg-muted rounded-lg p-4 border border-border">
                <div className="flex items-start gap-3 mb-3">
                  <Award className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-sm mb-1">Application Withdrawn</h3>
                    <p className="text-xs text-muted-foreground">
                      You can reapply anytime
                    </p>
                  </div>
                </div>
                <Button size="sm" className="w-full" onClick={() => setShowPartnerDialog(true)}>
                  Apply Again
                </Button>
              </div>
            )}
          </div>
        )}

        <div className="p-4 border-t border-border">
          <Button
            variant="ghost"
            onClick={handleSignOut}
            className={cn(
              "w-full justify-start gap-3",
              collapsed && "justify-center px-2"
            )}
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </Button>
        </div>
      </aside>

      <BecomePartnerDialog 
        open={showPartnerDialog} 
        onOpenChange={setShowPartnerDialog} 
      />
      
      {applicationId && (
        <>
          <WithdrawApplicationDialog
            open={showWithdrawDialog}
            onOpenChange={setShowWithdrawDialog}
            applicationId={applicationId}
            onSuccess={() => {
              refreshAppStatus();
              setShowWithdrawDialog(false);
            }}
          />
          
          {rejectionDetails && (
            <RejectionReasonDialog
              open={showRejectionDialog}
              onOpenChange={setShowRejectionDialog}
              category={rejectionDetails.category}
              details={rejectionDetails.details}
              suggestions={rejectionDetails.suggestions}
              canReapply={rejectionDetails.canReapply}
              rejectionCount={rejectionDetails.rejectionCount}
              onReapply={() => {
                setShowRejectionDialog(false);
                setShowPartnerDialog(true);
              }}
              onContactSupport={() => {
                window.location.href = '/contact-us';
              }}
            />
          )}
        </>
      )}
    </>
  );
}
