import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GlassCard } from '@/components/mission/GlassCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Activity, 
  Wifi, 
  WifiOff, 
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Zap,
  Clock,
  MessageSquare,
  Bot
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export function ActivityStream({ maxItems = 15, collapsed = false, onToggle }) {
  const [activities, setActivities] = useState([]);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [gatewayRunning, setGatewayRunning] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(collapsed);
  
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const pingIntervalRef = useRef(null);

  const addActivity = useCallback((activity) => {
    setActivities(prev => {
      const newActivities = [activity, ...prev].slice(0, maxItems);
      return newActivities;
    });
  }, [maxItems]);

  const connectWebSocket = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;
    
    setConnecting(true);
    
    // Convert HTTP URL to WebSocket URL
    const wsUrl = API_URL.replace('https://', 'wss://').replace('http://', 'ws://');
    
    try {
      wsRef.current = new WebSocket(`${wsUrl}/ws/activity`);
      
      wsRef.current.onopen = () => {
        console.log('Activity WebSocket connected');
        setConnected(true);
        setConnecting(false);
        
        // Start ping interval
        pingIntervalRef.current = setInterval(() => {
          if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: 'ping' }));
          }
        }, 25000);
      };
      
      wsRef.current.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          
          switch (message.type) {
            case 'status':
              setGatewayRunning(message.gateway_running);
              if (message.recent_activities) {
                setActivities(message.recent_activities.map((a, i) => ({
                  id: `initial-${i}`,
                  ...a,
                  timestamp: a.timestamp || new Date().toISOString()
                })));
              }
              break;
              
            case 'activity':
              addActivity({
                id: Date.now(),
                type: 'activity',
                message: message.data?.message || JSON.stringify(message.data),
                source: message.data?.source || 'gateway',
                level: message.data?.level || 'INFO',
                timestamp: message.timestamp
              });
              break;
              
            case 'heartbeat':
              // Update connection count if needed
              break;
              
            case 'pong':
            case 'keepalive':
              // Connection is healthy
              break;
              
            default:
              console.log('Unknown message type:', message.type);
          }
        } catch (e) {
          console.error('Failed to parse WebSocket message:', e);
        }
      };
      
      wsRef.current.onclose = () => {
        console.log('Activity WebSocket disconnected');
        setConnected(false);
        setConnecting(false);
        
        if (pingIntervalRef.current) {
          clearInterval(pingIntervalRef.current);
        }
        
        // Reconnect after 5 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          connectWebSocket();
        }, 5000);
      };
      
      wsRef.current.onerror = (error) => {
        console.error('Activity WebSocket error:', error);
        setConnecting(false);
      };
      
    } catch (error) {
      console.error('Failed to connect WebSocket:', error);
      setConnecting(false);
    }
  }, [addActivity]);

  useEffect(() => {
    connectWebSocket();
    
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (pingIntervalRef.current) {
        clearInterval(pingIntervalRef.current);
      }
    };
  }, [connectWebSocket]);

  const handleToggle = () => {
    setIsCollapsed(!isCollapsed);
    onToggle?.(!isCollapsed);
  };

  const formatTimestamp = (ts) => {
    if (!ts) return '';
    try {
      const date = new Date(ts);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return '';
    }
  };

  const getActivityIcon = (activity) => {
    const source = activity.source?.toLowerCase() || '';
    if (source.includes('agent') || source.includes('bot')) return Bot;
    if (source.includes('message')) return MessageSquare;
    return Zap;
  };

  const getLevelColor = (level) => {
    switch (level?.toUpperCase()) {
      case 'ERROR': return 'text-red-400 bg-red-500/10';
      case 'WARN': case 'WARNING': return 'text-amber-400 bg-amber-500/10';
      case 'SUCCESS': return 'text-emerald-400 bg-emerald-500/10';
      default: return 'text-blue-400 bg-blue-500/10';
    }
  };

  return (
    <GlassCard 
      className="relative overflow-hidden"
      noPadding
    >
      {/* Header */}
      <div 
        className="flex items-center justify-between p-4 border-b border-white/5 cursor-pointer hover:bg-white/5 transition-colors"
        onClick={handleToggle}
      >
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${connected ? 'bg-emerald-500/20' : 'bg-white/10'}`}>
            <Activity className={`w-5 h-5 ${connected ? 'text-emerald-400' : 'text-white/50'}`} />
          </div>
          <div>
            <h3 className="font-medium text-white">Activity Stream</h3>
            <div className="flex items-center gap-2 text-xs text-white/50">
              {connected ? (
                <>
                  <Wifi className="w-3 h-3 text-emerald-400" />
                  <span>Live</span>
                </>
              ) : connecting ? (
                <>
                  <RefreshCw className="w-3 h-3 animate-spin" />
                  <span>Connecting...</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3 text-red-400" />
                  <span>Disconnected</span>
                </>
              )}
              {gatewayRunning && (
                <Badge className="ml-2 text-xs bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                  Gateway Active
                </Badge>
              )}
            </div>
          </div>
        </div>
        <Button variant="ghost" size="sm" className="text-white/50">
          {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </Button>
      </div>

      {/* Activity List */}
      {!isCollapsed && (
        <div className="max-h-64 overflow-y-auto">
          {activities.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-white/30">
              <Clock className="w-8 h-8 mb-2 opacity-50" />
              <p className="text-sm">Waiting for activity...</p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {activities.map((activity, idx) => {
                const Icon = getActivityIcon(activity);
                return (
                  <div 
                    key={activity.id || idx}
                    className="px-4 py-3 hover:bg-white/5 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-1.5 rounded-lg shrink-0 ${getLevelColor(activity.level)}`}>
                        <Icon className="w-3 h-3" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white/80 break-words line-clamp-2">
                          {activity.message}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-white/30">
                            {formatTimestamp(activity.timestamp)}
                          </span>
                          {activity.source && (
                            <span className="text-xs text-white/20">
                              • {activity.source}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Reconnect Button */}
      {!connected && !connecting && (
        <div className="p-2 border-t border-white/5">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              connectWebSocket();
            }}
            className="w-full text-white/50 hover:text-white"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Reconnect
          </Button>
        </div>
      )}
    </GlassCard>
  );
}

export default ActivityStream;
