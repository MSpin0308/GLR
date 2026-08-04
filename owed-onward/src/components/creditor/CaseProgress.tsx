import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Clock, TrendingUp } from "lucide-react";

interface CaseProgressProps {
  status: string;
  collectedAmount: number;
  totalOwed: number;
  activatedDate: string;
  lastActivityDate: string;
  lastActivityDescription: string;
}

const statusConfig: Record<string, { label: string; color: string }> = {
  pending_review: { label: "Pending Review", color: "bg-yellow-500" },
  contract_pending: { label: "Contract Pending", color: "bg-blue-500" },
  contract_signed: { label: "Contract Signed", color: "bg-indigo-500" },
  active: { label: "Active", color: "bg-green-500" },
  settled: { label: "Settled", color: "bg-emerald-500" },
  closed: { label: "Closed", color: "bg-gray-500" },
  dormant: { label: "Dormant", color: "bg-orange-500" },
  legal_action: { label: "Legal Action", color: "bg-red-500" },
};

export default function CaseProgress({
  status,
  collectedAmount,
  totalOwed,
  activatedDate,
  lastActivityDate,
  lastActivityDescription,
}: CaseProgressProps) {
  const statusInfo = statusConfig[status] || { label: status, color: "bg-gray-500" };
  const progressPercent = totalOwed > 0 ? Math.min((collectedAmount / totalOwed) * 100, 100) : 0;
  
  const daysSinceActivation = Math.floor(
    (Date.now() - new Date(activatedDate).getTime()) / (1000 * 60 * 60 * 24)
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Case Progress</span>
          <Badge className={statusInfo.color}>{statusInfo.label}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Collection Progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Collection Progress</span>
            <span className="font-semibold">{progressPercent.toFixed(1)}%</span>
          </div>
          <Progress value={progressPercent} className="h-3" />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Collected: ${collectedAmount.toLocaleString()}</span>
            <span>Total: ${totalOwed.toLocaleString()}</span>
          </div>
        </div>

        {/* Time Metrics */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span className="text-sm">Days Active</span>
            </div>
            <p className="text-2xl font-bold">{daysSinceActivation}</p>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 text-muted-foreground">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm">Last Activity</span>
            </div>
            <p className="text-sm font-medium">
              {new Date(lastActivityDate).toLocaleDateString()}
            </p>
          </div>
        </div>

        {/* Last Activity */}
        {lastActivityDescription && (
          <div className="rounded-lg bg-muted p-3">
            <p className="text-sm font-medium mb-1">Most Recent Update</p>
            <p className="text-sm text-muted-foreground">{lastActivityDescription}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
