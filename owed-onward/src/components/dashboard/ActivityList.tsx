import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface Activity {
  id: string;
  title: string;
  description?: string;
  timestamp: string;
  status?: "success" | "pending" | "failed";
  amount?: string;
}

interface ActivityListProps {
  activities: Activity[];
  title?: string;
  className?: string;
}

export function ActivityList({ activities, title = "Recent Activity", className }: ActivityListProps) {
  const getStatusColor = (status?: string) => {
    switch (status) {
      case "success":
        return "bg-accent/10 text-accent border-accent/20";
      case "pending":
        return "bg-primary/10 text-primary border-primary/20";
      case "failed":
        return "bg-destructive/10 text-destructive border-destructive/20";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  return (
    <Card className={cn("shadow-card", className)}>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No recent activity</p>
          ) : (
            activities.map((activity) => (
              <div key={activity.id} className="flex items-start justify-between gap-4 pb-4 border-b last:border-0 last:pb-0">
                <div className="flex-1 space-y-1">
                  <p className="text-sm font-medium leading-none">{activity.title}</p>
                  {activity.description && (
                    <p className="text-sm text-muted-foreground">{activity.description}</p>
                  )}
                  <p className="text-xs text-muted-foreground">{activity.timestamp}</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  {activity.amount && (
                    <p className="text-sm font-semibold text-foreground">{activity.amount}</p>
                  )}
                  {activity.status && (
                    <Badge variant="outline" className={getStatusColor(activity.status)}>
                      {activity.status}
                    </Badge>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
