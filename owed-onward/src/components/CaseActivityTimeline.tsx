import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Clock, 
  MessageSquare, 
  FileText, 
  DollarSign, 
  RefreshCw,
  Upload,
  CheckCircle,
  XCircle,
  AlertCircle,
  User
} from "lucide-react";

interface TimelineEvent {
  id: string;
  type: 'comment' | 'document' | 'payment' | 'status_change';
  timestamp: string;
  title: string;
  description: string;
  user_name: string;
  metadata?: any;
  is_internal?: boolean;
}

interface CaseActivityTimelineProps {
  caseId: string;
  isStaff?: boolean; // If true, show internal activities; if false, filter them out
}

export default function CaseActivityTimeline({ caseId, isStaff = false }: CaseActivityTimelineProps) {
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchActivity();
    setupRealtimeSubscriptions();
  }, [caseId]);

  const setupRealtimeSubscriptions = () => {
    // Subscribe to comments
    const commentsChannel = supabase
      .channel(`case-comments-${caseId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'case_comments',
          filter: `case_id=eq.${caseId}`
        },
        () => fetchActivity()
      )
      .subscribe();

    // Subscribe to documents
    const documentsChannel = supabase
      .channel(`case-documents-${caseId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'documents',
          filter: `case_id=eq.${caseId}`
        },
        () => fetchActivity()
      )
      .subscribe();

    // Subscribe to payments
    const paymentsChannel = supabase
      .channel(`case-payments-${caseId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'payments',
          filter: `case_id=eq.${caseId}`
        },
        () => fetchActivity()
      )
      .subscribe();

    // Subscribe to case status changes
    const casesChannel = supabase
      .channel(`case-status-${caseId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'cases',
          filter: `id=eq.${caseId}`
        },
        () => fetchActivity()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(commentsChannel);
      supabase.removeChannel(documentsChannel);
      supabase.removeChannel(paymentsChannel);
      supabase.removeChannel(casesChannel);
    };
  };

  const fetchActivity = async () => {
    try {
      setLoading(true);
      const allEvents: TimelineEvent[] = [];

      // Fetch case activities (new Phase 2 table)
      // For non-staff, only fetch non-internal activities
      let activitiesQuery = supabase
        .from('case_activities')
        .select('id, activity_type, description, outcome, performed_at, performed_by, internal_only')
        .eq('case_id', caseId);
      
      // Filter out internal activities for non-staff users
      if (!isStaff) {
        activitiesQuery = activitiesQuery.eq('internal_only', false);
      }
      
      const { data: activities } = await activitiesQuery.order('performed_at', { ascending: false });

      // Fetch user profiles for activities
      const activityUserIds = [...new Set(activities?.map(a => a.performed_by).filter(Boolean) || [])];
      const { data: activityProfiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', activityUserIds);

      const profilesMap = new Map(activityProfiles?.map(p => [p.id, p.full_name]) || []);

      activities?.forEach(activity => {
        allEvents.push({
          id: `activity-${activity.id}`,
          type: 'status_change', // Map activity types to event types
          timestamp: activity.performed_at,
          title: activity.activity_type.replace(/([A-Z])/g, ' $1').trim(),
          description: activity.description,
          user_name: profilesMap.get(activity.performed_by) || 'System',
          is_internal: activity.internal_only,
          metadata: { outcome: activity.outcome }
        });
      });

      // Fetch documents
      const { data: documents } = await supabase
        .from('documents')
        .select('id, file_name, document_type, created_at, uploaded_by')
        .eq('case_id', caseId);

      const docUserIds = [...new Set(documents?.map(d => d.uploaded_by) || [])];
      const { data: docProfiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', docUserIds);

      const docProfilesMap = new Map(docProfiles?.map(p => [p.id, p.full_name]) || []);

      documents?.forEach(doc => {
        allEvents.push({
          id: `document-${doc.id}`,
          type: 'document',
          timestamp: doc.created_at,
          title: 'Document Uploaded',
          description: `${doc.file_name} (${doc.document_type.replace(/_/g, ' ')})`,
          user_name: docProfilesMap.get(doc.uploaded_by) || 'Unknown User',
          metadata: { document_type: doc.document_type }
        });
      });

      // Fetch payments
      const { data: payments } = await supabase
        .from('payments')
        .select('id, amount, payment_status, payment_method, created_at, created_by')
        .eq('case_id', caseId);

      const paymentUserIds = [...new Set(payments?.map(p => p.created_by).filter(Boolean) || [])];
      const { data: paymentProfiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', paymentUserIds);

      const paymentProfilesMap = new Map(paymentProfiles?.map(p => [p.id, p.full_name]) || []);

      payments?.forEach(payment => {
        allEvents.push({
          id: `payment-${payment.id}`,
          type: 'payment',
          timestamp: payment.created_at,
          title: `Payment ${payment.payment_status}`,
          description: `$${parseFloat(String(payment.amount)).toFixed(2)} via ${payment.payment_method?.replace(/_/g, ' ')}`,
          user_name: payment.created_by ? (paymentProfilesMap.get(payment.created_by) || 'System') : 'System',
          metadata: { 
            status: payment.payment_status,
            amount: payment.amount 
          }
        });
      });

      // Fetch status changes from audit log
      const { data: statusChanges } = await supabase
        .from('audit_log')
        .select('id, created_at, user_id, old_values, new_values')
        .eq('entity_type', 'cases')
        .eq('entity_id', caseId)
        .eq('action', 'UPDATE');

      const statusUserIds = [...new Set(statusChanges?.map(s => s.user_id).filter(Boolean) || [])];
      const { data: statusProfiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', statusUserIds);

      const statusProfilesMap = new Map(statusProfiles?.map(p => [p.id, p.full_name]) || []);

      statusChanges?.forEach(change => {
        const oldValues = change.old_values as any;
        const newValues = change.new_values as any;
        
        if (newValues?.status && oldValues?.status !== newValues?.status) {
          allEvents.push({
            id: `status-${change.id}`,
            type: 'status_change',
            timestamp: change.created_at,
            title: 'Status Changed',
            description: `From "${oldValues.status.replace(/_/g, ' ')}" to "${newValues.status.replace(/_/g, ' ')}"`,
            user_name: change.user_id ? (statusProfilesMap.get(change.user_id) || 'System') : 'System',
            metadata: {
              old_status: oldValues.status,
              new_status: newValues.status
            }
          });
        }
      });

      // Sort by timestamp descending (most recent first)
      allEvents.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      setEvents(allEvents);
    } catch (error: any) {
      console.error('Error fetching activity:', error);
      toast.error('Failed to load activity timeline');
    } finally {
      setLoading(false);
    }
  };

  const getEventIcon = (type: string, metadata?: any) => {
    switch (type) {
      case 'comment':
        return <MessageSquare className="h-4 w-4" />;
      case 'document':
        return <FileText className="h-4 w-4" />;
      case 'payment':
        if (metadata?.status === 'completed') {
          return <CheckCircle className="h-4 w-4 text-green-600" />;
        } else if (metadata?.status === 'failed') {
          return <XCircle className="h-4 w-4 text-red-600" />;
        }
        return <DollarSign className="h-4 w-4" />;
      case 'status_change':
        return <RefreshCw className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getEventColor = (type: string, metadata?: any) => {
    switch (type) {
      case 'comment':
        return 'bg-blue-100 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300';
      case 'document':
        return 'bg-purple-100 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300';
      case 'payment':
        if (metadata?.status === 'completed') {
          return 'bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-300';
        } else if (metadata?.status === 'failed') {
          return 'bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-300';
        }
        return 'bg-emerald-100 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300';
      case 'status_change':
        return 'bg-orange-100 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300';
      default:
        return 'bg-gray-100 dark:bg-gray-900/20 text-gray-700 dark:text-gray-300';
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString() + " " + date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-primary" />
          <CardTitle>Activity Timeline</CardTitle>
          <Badge variant="secondary">{events.length}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          All case events in chronological order
        </p>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[600px] pr-4">
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading timeline...
            </div>
          ) : events.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No activity yet</p>
            </div>
          ) : (
            <div className="relative space-y-6">
              {/* Timeline line */}
              <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-border" />
              
              {events.map((event, index) => (
                <div key={event.id} className="relative flex gap-4">
                  {/* Icon */}
                  <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${getEventColor(event.type, event.metadata)} z-10`}>
                    {getEventIcon(event.type, event.metadata)}
                  </div>
                  
                  {/* Content */}
                  <div className="flex-1 pb-4">
                    <div className="bg-card border rounded-lg p-4 shadow-sm">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-semibold text-sm">
                              {event.title}
                            </h4>
                            {event.is_internal && (
                              <Badge variant="secondary" className="text-xs">
                                Internal
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {event.description}
                          </p>
                        </div>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatTimestamp(event.timestamp)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <User className="h-3 w-3" />
                        <span>{event.user_name}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
