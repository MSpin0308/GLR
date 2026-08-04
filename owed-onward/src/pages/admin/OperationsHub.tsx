import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Inbox, 
  FileText, 
  FileCheck, 
  Search, 
  Gavel, 
  Mail, 
  AlertTriangle, 
  Users, 
  Clock,
  ChevronRight,
  RefreshCw,
  Upload,
  UserPlus,
  Handshake,
  Stamp,
  PlayCircle,
  FolderOpen
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface TaskCounts {
  intakeQueue: number;
  bulkSubmissions: number;
  leadsInbox: number;
  partnerApplications: number;
  contractReview: number;
  acknowledgmentQueue: number;
  notarizationQueue: number;
  caseActivation: number;
  casesNeedingResearch: number;
  casesReadyForEnforcement: number;
  bankruptcyAlerts: number;
  debtorConflicts: number;
  renewalsDue: number;
  lettersPending: number;
}

interface TaskCategory {
  key: keyof TaskCounts;
  title: string;
  description: string;
  icon: React.ElementType;
  href: string;
  priority: "high" | "medium" | "low";
  color: string;
}

interface TaskSection {
  title: string;
  description: string;
  categories: TaskCategory[];
}

const taskSections: TaskSection[] = [
  {
    title: "Intake & Leads",
    description: "New submissions and lead management",
    categories: [
      {
        key: "intakeQueue",
        title: "Intake Queue",
        description: "Cases pending review and approval",
        icon: Inbox,
        href: "/admin/intake",
        priority: "high",
        color: "text-red-500"
      },
      {
        key: "bulkSubmissions",
        title: "Bulk Submissions",
        description: "Batch uploads awaiting review",
        icon: Upload,
        href: "/admin/bulk-submissions-inbox",
        priority: "high",
        color: "text-orange-500"
      },
      {
        key: "leadsInbox",
        title: "Leads Inbox",
        description: "New leads from website",
        icon: UserPlus,
        href: "/admin/leads-inbox",
        priority: "medium",
        color: "text-blue-500"
      },
      {
        key: "partnerApplications",
        title: "Partner Applications",
        description: "Pending partnership requests",
        icon: Handshake,
        href: "/admin/intake-hub?tab=partners",
        priority: "medium",
        color: "text-purple-500"
      }
    ]
  },
  {
    title: "Contracts & Legal",
    description: "Contract processing and legal documents",
    categories: [
      {
        key: "contractReview",
        title: "Contract Review",
        description: "Contracts awaiting admin review",
        icon: FileText,
        href: "/admin/contract-review",
        priority: "high",
        color: "text-orange-500"
      },
      {
        key: "acknowledgmentQueue",
        title: "Acknowledgment Queue",
        description: "Pending acknowledgment reviews",
        icon: FileCheck,
        href: "/admin/acknowledgment-review",
        priority: "medium",
        color: "text-yellow-500"
      },
      {
        key: "notarizationQueue",
        title: "Notarization Queue",
        description: "Documents awaiting notarization",
        icon: Stamp,
        href: "/admin/notarization-queue",
        priority: "medium",
        color: "text-indigo-500"
      },
      {
        key: "caseActivation",
        title: "Case Activation",
        description: "Signed contracts ready to activate",
        icon: PlayCircle,
        href: "/admin/case-activation",
        priority: "high",
        color: "text-green-500"
      }
    ]
  },
  {
    title: "Case Management",
    description: "Active case operations and research",
    categories: [
      {
        key: "casesNeedingResearch",
        title: "Cases Needing Research",
        description: "Active cases without debtor profiles",
        icon: Search,
        href: "/admin/discovery-dashboard",
        priority: "medium",
        color: "text-blue-500"
      },
      {
        key: "casesReadyForEnforcement",
        title: "Ready for Enforcement",
        description: "Cases with verified assets, no enforcement started",
        icon: Gavel,
        href: "/admin/enforcement-dashboard",
        priority: "medium",
        color: "text-purple-500"
      },
      {
        key: "bankruptcyAlerts",
        title: "Bankruptcy Alerts",
        description: "Cases with bankruptcy filings detected",
        icon: AlertTriangle,
        href: "/admin/bankruptcy-cases",
        priority: "high",
        color: "text-red-600"
      },
      {
        key: "debtorConflicts",
        title: "Debtor Conflicts",
        description: "Cross-client debtor conflicts",
        icon: Users,
        href: "/admin/debtor-conflicts",
        priority: "high",
        color: "text-orange-600"
      },
      {
        key: "renewalsDue",
        title: "Renewals Due",
        description: "Judgments expiring within 90 days",
        icon: Clock,
        href: "/admin/renewal-tracker",
        priority: "medium",
        color: "text-amber-500"
      }
    ]
  },
  {
    title: "Campaigns & Outreach",
    description: "Letter campaigns and communications",
    categories: [
      {
        key: "lettersPending",
        title: "Letters Pending",
        description: "Letter campaigns awaiting processing",
        icon: Mail,
        href: "/admin/letter-campaigns",
        priority: "low",
        color: "text-indigo-500"
      }
    ]
  }
];

export default function OperationsHub() {
  const navigate = useNavigate();
  const [counts, setCounts] = useState<TaskCounts>({
    intakeQueue: 0,
    bulkSubmissions: 0,
    leadsInbox: 0,
    partnerApplications: 0,
    contractReview: 0,
    acknowledgmentQueue: 0,
    notarizationQueue: 0,
    caseActivation: 0,
    casesNeedingResearch: 0,
    casesReadyForEnforcement: 0,
    bankruptcyAlerts: 0,
    debtorConflicts: 0,
    renewalsDue: 0,
    lettersPending: 0
  });
  const [loading, setLoading] = useState(true);

  const fetchCounts = async () => {
    setLoading(true);
    try {
      const [
        intakeResult,
        bulkResult,
        leadsResult,
        partnerResult,
        contractResult,
        acknowledgmentResult,
        notarizationResult,
        activationResult,
        researchResult,
        enforcementResult,
        bankruptcyResult,
        conflictsResult,
        renewalsResult,
        lettersResult
      ] = await Promise.all([
        // Intake Queue - pending_review cases
        supabase.from("cases").select("id", { count: "exact", head: true }).eq("status", "pending_review"),
        // Bulk Submissions - submitted batches
        supabase.from("case_batches").select("id", { count: "exact", head: true }).eq("batch_status", "submitted"),
        // Leads Inbox - new leads
        supabase.from("leads").select("id", { count: "exact", head: true }).eq("status", "new"),
        // Partner Applications - pending
        supabase.from("bulk_case_submissions").select("id", { count: "exact", head: true }).eq("status", "pending"),
        // Contract Review - unsigned contracts
        supabase.from("documents").select("id", { count: "exact", head: true })
          .eq("document_type", "assignment_contract")
          .is("signed_at", null),
        // Acknowledgment Queue
        supabase.from("documents").select("id", { count: "exact", head: true })
          .eq("document_type", "acknowledgment_of_assignment")
          .is("signed_at", null),
        // Notarization Queue - signed but not notarized
        supabase.from("documents").select("id", { count: "exact", head: true })
          .eq("requires_notary", true)
          .not("signed_at", "is", null)
          .is("notarized_at", null),
        // Case Activation - contract_signed status
        supabase.from("cases").select("id", { count: "exact", head: true }).eq("status", "contract_signed"),
        // Cases Needing Research - active without debtor profile
        supabase.from("cases").select("id", { count: "exact", head: true })
          .eq("status", "active")
          .is("debtor_master_id", null),
        // Cases Ready for Enforcement - verified assets
        supabase.from("debtor_assets").select("case_id", { count: "exact", head: true })
          .eq("verified", true),
        // Bankruptcy Alerts
        supabase.from("cases").select("id", { count: "exact", head: true })
          .eq("has_bankruptcy_filing", true)
          .in("status", ["active", "pending_review"]),
        // Debtor Conflicts
        supabase.from("debtor_conflicts").select("id", { count: "exact", head: true })
          .eq("status", "pending"),
        // Renewals Due (within 90 days)
        supabase.from("cases").select("id", { count: "exact", head: true })
          .eq("status", "active")
          .gte("judgment_date", new Date(new Date().setFullYear(new Date().getFullYear() - 10 + 90/365)).toISOString().split('T')[0]),
        // Letters Pending
        supabase.from("letter_campaigns").select("id", { count: "exact", head: true })
          .eq("status", "pending")
      ]);

      setCounts({
        intakeQueue: intakeResult.count || 0,
        bulkSubmissions: bulkResult.count || 0,
        leadsInbox: leadsResult.count || 0,
        partnerApplications: partnerResult.count || 0,
        contractReview: contractResult.count || 0,
        acknowledgmentQueue: acknowledgmentResult.count || 0,
        notarizationQueue: notarizationResult.count || 0,
        caseActivation: activationResult.count || 0,
        casesNeedingResearch: researchResult.count || 0,
        casesReadyForEnforcement: enforcementResult.count || 0,
        bankruptcyAlerts: bankruptcyResult.count || 0,
        debtorConflicts: conflictsResult.count || 0,
        renewalsDue: renewalsResult.count || 0,
        lettersPending: lettersResult.count || 0
      });
    } catch (error) {
      console.error("Error fetching counts:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCounts();
  }, []);

  const totalTasks = Object.values(counts).reduce((a, b) => a + b, 0);
  const allCategories = taskSections.flatMap(s => s.categories);
  const highPriorityTasks = allCategories
    .filter(c => c.priority === "high")
    .reduce((sum, c) => sum + counts[c.key], 0);

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Operations Hub</h1>
            <p className="text-muted-foreground">Your daily task overview</p>
          </div>
          <Button variant="outline" onClick={fetchCounts} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-4xl font-bold text-primary">{totalTasks}</p>
                <p className="text-sm text-muted-foreground mt-1">Total Pending Tasks</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-red-500/10 to-red-500/5">
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-4xl font-bold text-red-600">{highPriorityTasks}</p>
                <p className="text-sm text-muted-foreground mt-1">High Priority Items</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-green-500/10 to-green-500/5">
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-4xl font-bold text-green-600">{counts.casesReadyForEnforcement}</p>
                <p className="text-sm text-muted-foreground mt-1">Ready to Enforce</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Task Sections */}
        {taskSections.map((section) => (
          <div key={section.title} className="space-y-4">
            <div className="border-b pb-2">
              <h2 className="text-xl font-semibold">{section.title}</h2>
              <p className="text-sm text-muted-foreground">{section.description}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {section.categories.map((category) => {
                const count = counts[category.key];
                const Icon = category.icon;
                
                return (
                  <Card 
                    key={category.key}
                    className={`cursor-pointer transition-all hover:shadow-lg hover:scale-[1.02] ${count > 0 ? 'ring-1 ring-primary/20' : ''}`}
                    onClick={() => navigate(category.href)}
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg bg-muted ${category.color}`}>
                            <Icon className="h-5 w-5" />
                          </div>
                          <div>
                            <CardTitle className="text-base">{category.title}</CardTitle>
                            <CardDescription className="text-xs line-clamp-1">
                              {category.description}
                            </CardDescription>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      </div>
                    </CardHeader>
                    <CardContent>
                      {loading ? (
                        <Skeleton className="h-10 w-16" />
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className={`text-3xl font-bold ${count > 0 ? 'text-foreground' : 'text-muted-foreground'}`}>
                            {count}
                          </span>
                          {count > 0 && category.priority === "high" && (
                            <Badge variant="destructive" className="text-xs">Urgent</Badge>
                          )}
                          {count > 0 && category.priority === "medium" && (
                            <Badge variant="secondary" className="text-xs">Action</Badge>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}
