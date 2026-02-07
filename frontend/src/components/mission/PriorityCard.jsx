import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, Clock, AlertTriangle } from 'lucide-react';

export function PriorityCard({ priority, onApprove, onDeny }) {
  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case 'urgent': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'warning': return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      case 'good': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      default: return 'bg-white/20 text-white/60 border-white/30';
    }
  };

  return (
    <div className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-white/20 transition-all">
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 text-xl font-bold">
          {priority.number}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-medium text-white truncate">{priority.title}</h3>
            <Badge className={getStatusColor(priority.status)}>
              {priority.status}
            </Badge>
          </div>
          
          <div className="mt-1 flex items-center gap-2 text-sm text-white/60">
            <Clock className="w-4 h-4" />
            <span>{priority.dueTime}</span>
          </div>
          
          {priority.description && (
            <p className="mt-2 text-sm text-white/80">{priority.description}</p>
          )}
          
          <div className="mt-4 flex items-center gap-3">
            <Button
              size="sm"
              className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20"
              onClick={() => onApprove(priority.id)}
              title="Approve this priority - this action can be undone later if needed"
            >
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Approve
            </Button>
            
            <Button
              size="sm"
              className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20"
              onClick={() => onDeny(priority.id)}
              title="Deny or postpone this priority - you can revisit this later"
            >
              <XCircle className="w-4 h-4 mr-2" />
              Deny
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}