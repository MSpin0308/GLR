import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bell, Eye, Briefcase, MapPin, TrendingUp, Clock, AlertTriangle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Alert {
  id: string;
  alert_type: string;
  alert_message: string;
  created_at: string;
  read_at: string | null;
  lead_id: string | null;
}

interface MonitoringAlertsProps {
  alerts: Alert[];
  onMarkRead: (alertId: string) => void;
  onViewLead: (leadId: string) => void;
}

export function MonitoringAlerts({ alerts, onMarkRead, onViewLead }: MonitoringAlertsProps) {
  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'new_employer_found':
        return <Briefcase className="h-5 w-5 text-green-500" />;
      case 'new_address_found':
        return <MapPin className="h-5 w-5 text-blue-500" />;
      case 'confidence_changed':
        return <TrendingUp className="h-5 w-5 text-yellow-500" />;
      case 'paid_service_recommended':
        return <Clock className="h-5 w-5 text-orange-500" />;
      case 'long_term_dormant':
        return <AlertTriangle className="h-5 w-5 text-red-500" />;
      default:
        return <Bell className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getAlertTypeLabel = (type: string) => {
    switch (type) {
      case 'new_employer_found':
        return 'New Employer';
      case 'new_address_found':
        return 'New Address';
      case 'confidence_changed':
        return 'Confidence Update';
      case 'paid_service_recommended':
        return 'Service Recommended';
      case 'long_term_dormant':
        return 'Long-term Dormant';
      default:
        return type;
    }
  };

  const unreadAlerts = alerts.filter(a => !a.read_at);
  const readAlerts = alerts.filter(a => a.read_at);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Alert Feed</CardTitle>
            <CardDescription>New findings and recommendations</CardDescription>
          </div>
          {unreadAlerts.length > 0 && (
            <Badge variant="destructive">{unreadAlerts.length} New</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {alerts.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Bell className="h-12 w-12 mx-auto mb-3 opacity-20" />
            <p>No alerts yet</p>
            <p className="text-sm">New findings will appear here</p>
          </div>
        ) : (
          <>
            {/* Unread alerts */}
            {unreadAlerts.map((alert) => (
              <div
                key={alert.id}
                className="flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
              >
                <div className="pt-0.5">{getAlertIcon(alert.alert_type)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="outline" className="text-xs">
                      {getAlertTypeLabel(alert.alert_type)}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(alert.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="text-sm font-medium">{alert.alert_message}</p>
                  <div className="flex gap-2 mt-2">
                    {alert.lead_id && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs"
                        onClick={() => onViewLead(alert.lead_id!)}
                      >
                        <Eye className="h-3 w-3 mr-1" />
                        View Lead
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs"
                      onClick={() => onMarkRead(alert.id)}
                    >
                      Mark Read
                    </Button>
                  </div>
                </div>
              </div>
            ))}

            {/* Read alerts (collapsed) */}
            {readAlerts.length > 0 && (
              <details className="pt-3 border-t">
                <summary className="text-sm text-muted-foreground cursor-pointer hover:text-foreground">
                  Show {readAlerts.length} read alerts
                </summary>
                <div className="space-y-2 mt-3">
                  {readAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className="flex items-start gap-3 p-2 rounded-lg opacity-50"
                    >
                      <div className="pt-0.5">{getAlertIcon(alert.alert_type)}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className="text-xs">
                            {getAlertTypeLabel(alert.alert_type)}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(alert.created_at), { addSuffix: true })}
                          </span>
                        </div>
                        <p className="text-sm">{alert.alert_message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
