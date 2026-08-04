import React from 'react';
import { Button } from '@/components/ui/button';
import { 
  AlertTriangle,
  DollarSign,
  Shield,
  Server,
  ChevronRight,
  Zap
} from 'lucide-react';

const TrafficLight = ({ status, label, message, recommendation, onFix }) => {
  const getStatusColors = (status) => {
    switch (status.toLowerCase()) {
      case 'green': return {
        bg: 'bg-emerald-500',
        glow: 'shadow-emerald-500/50',
        text: 'text-emerald-400'
      };
      case 'yellow': return {
        bg: 'bg-amber-500',
        glow: 'shadow-amber-500/50',
        text: 'text-amber-400'
      };
      case 'red': return {
        bg: 'bg-red-500',
        glow: 'shadow-red-500/50',
        text: 'text-red-400'
      };
      default: return {
        bg: 'bg-white/20',
        glow: 'shadow-white/20',
        text: 'text-white/60'
      };
    }
  };

  const colors = getStatusColors(status);

  return (
    <div className="flex items-start gap-4 p-4 rounded-xl bg-white/5 border border-white/10">
      <div className={`w-6 h-6 rounded-full ${colors.bg} shadow-lg ${colors.glow}`} />
      
      <div className="flex-1 min-w-0">
        <h4 className="font-medium text-white">{label}</h4>
        <p className="mt-1 text-sm text-white/60">{message}</p>
        
        {status !== 'green' && recommendation && (
          <Button
            size="sm"
            className="mt-3 w-full justify-between bg-white/5 hover:bg-white/10 text-white"
            onClick={onFix}
            title="Apply recommended fix - you can undo this later if needed"
          >
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4" />
              <span>{recommendation}</span>
            </div>
            <ChevronRight className="w-4 h-4" />
          </Button>
        )}
      </div>
    </div>
  );
};

export function HealthMonitor({ status, onFix }) {
  return (
    <div className="space-y-4">
      <TrafficLight
        status={status.costs.level}
        label="Cost Control"
        message={status.costs.message}
        recommendation={status.costs.fix}
        onFix={() => onFix('costs')}
      />
      
      <TrafficLight
        status={status.security.level}
        label="System Security"
        message={status.security.message}
        recommendation={status.security.fix}
        onFix={() => onFix('security')}
      />
      
      <TrafficLight
        status={status.system.level}
        label="Overall Health"
        message={status.system.message}
        recommendation={status.system.fix}
        onFix={() => onFix('system')}
      />
    </div>
  );
}