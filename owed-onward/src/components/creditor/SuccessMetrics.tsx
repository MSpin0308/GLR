import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Trophy, 
  Target, 
  TrendingUp, 
  Calendar,
  Award,
  Sparkles,
  Zap
} from "lucide-react";

interface Achievement {
  id: string;
  achievement_type: string;
  achievement_name: string;
  achievement_description: string;
  achieved_at: string;
  metadata: any;
}

interface Stats {
  totalCases: number;
  totalCollected: number;
  activeCases: number;
  successRate: number;
  avgDaysToFirstPayment: number;
}

export function SuccessMetrics() {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [stats, setStats] = useState<Stats>({
    totalCases: 0,
    totalCollected: 0,
    activeCases: 0,
    successRate: 0,
    avgDaysToFirstPayment: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Fetch achievements
    const { data: achievementData } = await supabase
      .from("user_achievements")
      .select("*")
      .eq("user_id", user.id)
      .order("achieved_at", { ascending: false })
      .limit(10);

    if (achievementData) setAchievements(achievementData as Achievement[]);

    // Fetch case statistics
    const { data: cases } = await supabase
      .from("cases")
      .select("id, status, submitted_at, creditor_id")
      .eq("creditor_id", user.id);

    if (cases) {
      const totalCases = cases.length;
      const activeCases = cases.filter(c => c.status === "active").length;
      const settledCases = cases.filter(c => c.status === "settled").length;

      const caseIds = cases.map(c => c.id);

      // Get payment data
      const { data: payments } = await supabase
        .from("payments")
        .select("amount, case_id, payment_date")
        .eq("payment_status", "completed")
        .in("case_id", caseIds);

      const totalCollected = payments?.reduce((sum, p) => sum + Number(p.amount), 0) || 0;

      // Calculate average days to first payment
      let totalDays = 0;
      let casesWithPayments = 0;

      for (const c of cases) {
        const casePayments = payments?.filter(p => p.case_id === c.id);
        if (casePayments && casePayments.length > 0) {
          const firstPayment = casePayments.sort((a, b) => 
            new Date(a.payment_date).getTime() - new Date(b.payment_date).getTime()
          )[0];
          
          const daysDiff = Math.floor(
            (new Date(firstPayment.payment_date).getTime() - new Date(c.submitted_at).getTime()) 
            / (1000 * 60 * 60 * 24)
          );
          
          totalDays += daysDiff;
          casesWithPayments++;
        }
      }

      const avgDays = casesWithPayments > 0 ? Math.round(totalDays / casesWithPayments) : 0;

      setStats({
        totalCases,
        totalCollected,
        activeCases,
        successRate: totalCases > 0 ? Math.round((settledCases / totalCases) * 100) : 0,
        avgDaysToFirstPayment: avgDays
      });

      // Award milestones
      await checkAndAwardMilestones(user.id, {
        totalCases,
        totalCollected,
        activeCases
      });
    }

    setLoading(false);
  };

  const checkAndAwardMilestones = async (userId: string, stats: any) => {
    const milestones = [];

    // Case submission milestones
    if (stats.totalCases >= 1) {
      milestones.push({
        type: "first_case",
        name: "First Case Submitted",
        description: "You've taken the first step towards recovery"
      });
    }
    if (stats.totalCases >= 10) {
      milestones.push({
        type: "cases_10",
        name: "10 Cases Strong",
        description: "Submitted 10 cases for recovery"
      });
    }
    if (stats.totalCases >= 50) {
      milestones.push({
        type: "cases_50",
        name: "Portfolio Builder",
        description: "Submitted 50 cases for recovery"
      });
    }

    // Collection milestones
    if (stats.totalCollected >= 10000) {
      milestones.push({
        type: "collected_10k",
        name: "$10K Recovered",
        description: "Collected over $10,000"
      });
    }
    if (stats.totalCollected >= 50000) {
      milestones.push({
        type: "collected_50k",
        name: "$50K Recovered",
        description: "Collected over $50,000"
      });
    }
    if (stats.totalCollected >= 100000) {
      milestones.push({
        type: "collected_100k",
        name: "$100K Milestone",
        description: "Collected over $100,000"
      });
    }

    // Award each milestone (function prevents duplicates)
    for (const milestone of milestones) {
      await supabase.rpc("award_achievement", {
        p_user_id: userId,
        p_achievement_type: milestone.type,
        p_achievement_name: milestone.name,
        p_achievement_description: milestone.description,
        p_metadata: {}
      });
    }
  };

  const getAchievementIcon = (type: string) => {
    if (type.startsWith("collected")) return <TrendingUp className="h-5 w-5 text-green-500" />;
    if (type.startsWith("cases")) return <Target className="h-5 w-5 text-blue-500" />;
    return <Award className="h-5 w-5 text-yellow-500" />;
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Success Metrics</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Loading your achievements...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-yellow-500" />
          Your Success Story
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Key Metrics */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="text-sm text-muted-foreground mb-1">Total Cases</p>
            <p className="text-2xl font-bold">{stats.totalCases}</p>
          </div>
          <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg">
            <p className="text-sm text-muted-foreground mb-1">Total Recovered</p>
            <p className="text-2xl font-bold text-green-600">
              ${stats.totalCollected.toLocaleString()}
            </p>
          </div>
          <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
            <p className="text-sm text-muted-foreground mb-1">Active Cases</p>
            <p className="text-2xl font-bold text-blue-600">{stats.activeCases}</p>
          </div>
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="text-sm text-muted-foreground mb-1">Avg Days to Payment</p>
            <p className="text-2xl font-bold">
              {stats.avgDaysToFirstPayment > 0 ? stats.avgDaysToFirstPayment : "N/A"}
            </p>
          </div>
        </div>

        {/* Recent Achievements */}
        {achievements.length > 0 && (
          <div>
            <h4 className="font-semibold mb-3 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-yellow-500" />
              Recent Achievements
            </h4>
            <div className="space-y-2">
              {achievements.slice(0, 5).map((achievement) => (
                <div 
                  key={achievement.id}
                  className="flex items-start gap-3 p-3 bg-background border rounded-lg hover:border-primary/50 transition-colors"
                >
                  {getAchievementIcon(achievement.achievement_type)}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{achievement.achievement_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {achievement.achievement_description}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      <Calendar className="h-3 w-3 inline mr-1" />
                      {new Date(achievement.achieved_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant="secondary" className="shrink-0">
                    <Zap className="h-3 w-3 mr-1" />
                    New
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Personal Best */}
        <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950 rounded-lg">
          <h4 className="font-semibold mb-2 flex items-center gap-2">
            <Award className="h-4 w-4" />
            Your Personal Best
          </h4>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Highest Single Recovery:</span>
              <span className="font-medium">Coming Soon</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Best Month:</span>
              <span className="font-medium">Coming Soon</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Fastest Recovery:</span>
              <span className="font-medium">Coming Soon</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
