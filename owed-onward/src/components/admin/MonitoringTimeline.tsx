import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, CheckCircle2, AlertCircle, PlayCircle, PauseCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface MonitoringTimelineProps {
  schedule: any;
  onRunCheckNow: () => void;
  onPause: () => void;
  onResume: () => void;
  onMarkRecovered: () => void;
}

export function MonitoringTimeline({
  schedule,
  onRunCheckNow,
  onPause,
  onResume,
  onMarkRecovered,
}: MonitoringTimelineProps) {
  const getCheckStatus = (lastCheck: string | null, nextCheck: string | null) => {
    if (!lastCheck) return { icon: AlertCircle, color: 'text-muted-foreground', text: 'Never run' };
    
    const daysSinceCheck = Math.floor(
      (Date.now() - new Date(lastCheck).getTime()) / (1000 * 60 * 60 * 24)
    );
    
    if (daysSinceCheck <= 15) {
      return { icon: CheckCircle2, color: 'text-green-500', text: `${daysSinceCheck} days ago` };
    } else if (daysSinceCheck <= 30) {
      return { icon: Clock, color: 'text-yellow-500', text: `${daysSinceCheck} days ago` };
    } else {
      return { icon: AlertCircle, color: 'text-red-500', text: `${daysSinceCheck} days ago` };
    }
  };

  const getNextCheckInfo = (nextCheck: string | null) => {
    if (!nextCheck) return 'Not scheduled';
    
    const daysUntil = Math.floor(
      (new Date(nextCheck).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
    
    if (daysUntil < 0) return 'Overdue';
    if (daysUntil === 0) return 'Today';
    if (daysUntil === 1) return 'Tomorrow';
    return `In ${daysUntil} days`;
  };

  const employmentStatus = getCheckStatus(
    schedule.last_osint_employment_run,
    schedule.next_employment_check
  );
  const addressStatus = getCheckStatus(
    schedule.last_osint_address_run,
    schedule.next_address_check
  );
  const socialStatus = getCheckStatus(
    schedule.last_osint_social_run,
    schedule.next_social_check
  );

  const daysSinceLastPaid = schedule.last_paid_service_run
    ? Math.floor(
        (Date.now() - new Date(schedule.last_paid_service_run).getTime()) / (1000 * 60 * 60 * 24)
      )
    : null;

  const daysSinceCreation = schedule.created_at
    ? Math.floor(
        (Date.now() - new Date(schedule.created_at).getTime()) / (1000 * 60 * 60 * 24)
      )
    : 0;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Monitoring Timeline</CardTitle>
            <CardDescription>Automated recheck schedule and status</CardDescription>
          </div>
          <Badge variant={schedule.status === 'active' ? 'default' : 'secondary'}>
            {schedule.status === 'active' ? 'Active' : schedule.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Timeline visualization */}
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 flex-1">
              <employmentStatus.icon className={`h-5 w-5 ${employmentStatus.color}`} />
              <div>
                <p className="font-medium">Employment Check</p>
                <p className="text-sm text-muted-foreground">{employmentStatus.text}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium">Next: {getNextCheckInfo(schedule.next_employment_check)}</p>
              <p className="text-xs text-muted-foreground">Every 30 days</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 flex-1">
              <addressStatus.icon className={`h-5 w-5 ${addressStatus.color}`} />
              <div>
                <p className="font-medium">Address Check</p>
                <p className="text-sm text-muted-foreground">{addressStatus.text}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium">Next: {getNextCheckInfo(schedule.next_address_check)}</p>
              <p className="text-xs text-muted-foreground">Every 60 days</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 flex-1">
              <socialStatus.icon className={`h-5 w-5 ${socialStatus.color}`} />
              <div>
                <p className="font-medium">Social Media Check</p>
                <p className="text-sm text-muted-foreground">{socialStatus.text}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium">Next: {getNextCheckInfo(schedule.next_social_check)}</p>
              <p className="text-xs text-muted-foreground">Every 90 days</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 flex-1">
              <Clock className={`h-5 w-5 ${
                daysSinceLastPaid === null || daysSinceLastPaid >= 180
                  ? 'text-yellow-500'
                  : 'text-green-500'
              }`} />
              <div>
                <p className="font-medium">Paid Service Check</p>
                <p className="text-sm text-muted-foreground">
                  {daysSinceLastPaid === null 
                    ? 'Never run' 
                    : daysSinceLastPaid >= 180
                    ? `${daysSinceLastPaid} days ago ⏰`
                    : `${daysSinceLastPaid} days ago`
                  }
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium">
                {daysSinceLastPaid === null || daysSinceLastPaid >= 180
                  ? 'Recommended'
                  : 'Not needed yet'}
              </p>
              <p className="text-xs text-muted-foreground">Every 180 days</p>
            </div>
          </div>

          {daysSinceCreation >= 365 && (
            <div className="flex items-center gap-4 p-3 bg-destructive/10 rounded-lg">
              <AlertCircle className="h-5 w-5 text-destructive shrink-0" />
              <div>
                <p className="font-medium text-destructive">Long-term Dormant</p>
                <p className="text-sm text-muted-foreground">
                  Case active for {daysSinceCreation} days - Manual review recommended
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex gap-2 pt-4 border-t">
          <Button onClick={onRunCheckNow} size="sm" disabled={schedule.status !== 'active'}>
            <PlayCircle className="mr-2 h-4 w-4" />
            Run Check Now
          </Button>
          
          {schedule.status === 'active' ? (
            <Button onClick={onPause} variant="outline" size="sm">
              <PauseCircle className="mr-2 h-4 w-4" />
              Pause Monitoring
            </Button>
          ) : (
            <Button onClick={onResume} variant="outline" size="sm">
              <PlayCircle className="mr-2 h-4 w-4" />
              Resume Monitoring
            </Button>
          )}
          
          <Button onClick={onMarkRecovered} variant="outline" size="sm">
            Mark as Recovered
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
