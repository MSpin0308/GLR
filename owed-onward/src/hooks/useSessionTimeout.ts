import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface UseSessionTimeoutOptions {
  timeoutMinutes?: number;
  warningMinutes?: number;
  onTimeout?: () => void;
  onWarning?: () => void;
  enabled?: boolean;
}

export function useSessionTimeout({
  timeoutMinutes = 30,
  warningMinutes = 25,
  onTimeout,
  onWarning,
  enabled = true
}: UseSessionTimeoutOptions = {}) {
  const [showWarning, setShowWarning] = useState(false);
  const [remainingTime, setRemainingTime] = useState(timeoutMinutes * 60);
  const lastActivityRef = useRef<number>(Date.now());
  const warningShownRef = useRef(false);
  const { toast } = useToast();

  const resetTimer = useCallback(() => {
    lastActivityRef.current = Date.now();
    setShowWarning(false);
    warningShownRef.current = false;
    setRemainingTime(timeoutMinutes * 60);
  }, [timeoutMinutes]);

  const handleActivity = useCallback(() => {
    if (enabled) {
      resetTimer();
    }
  }, [enabled, resetTimer]);

  const handleLogout = useCallback(async () => {
    toast({
      title: "Session Expired",
      description: "You have been logged out due to inactivity.",
      variant: "destructive"
    });
    
    await supabase.auth.signOut();
    window.location.href = '/auth';
  }, [toast]);

  useEffect(() => {
    if (!enabled) return;

    // Activity event listeners
    const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
    
    const throttledHandler = (() => {
      let lastCall = 0;
      return () => {
        const now = Date.now();
        if (now - lastCall >= 5000) { // Throttle to once per 5 seconds
          lastCall = now;
          handleActivity();
        }
      };
    })();

    events.forEach(event => {
      document.addEventListener(event, throttledHandler, { passive: true });
    });

    // Timer to check inactivity
    const interval = setInterval(() => {
      const now = Date.now();
      const elapsed = (now - lastActivityRef.current) / 1000;
      const remaining = (timeoutMinutes * 60) - elapsed;
      
      setRemainingTime(Math.max(0, Math.floor(remaining)));

      // Show warning at warning threshold
      if (remaining <= (timeoutMinutes - warningMinutes) * 60 && remaining > 0 && !warningShownRef.current) {
        warningShownRef.current = true;
        setShowWarning(true);
        onWarning?.();
        toast({
          title: "Session Expiring Soon",
          description: `Your session will expire in ${Math.ceil(remaining / 60)} minutes due to inactivity.`,
          variant: "destructive"
        });
      }

      // Timeout
      if (remaining <= 0) {
        onTimeout?.();
        handleLogout();
      }
    }, 1000);

    return () => {
      events.forEach(event => {
        document.removeEventListener(event, throttledHandler);
      });
      clearInterval(interval);
    };
  }, [enabled, timeoutMinutes, warningMinutes, handleActivity, handleLogout, onTimeout, onWarning, toast]);

  // Sync across tabs
  useEffect(() => {
    if (!enabled) return;

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'session_activity') {
        resetTimer();
      }
    };

    window.addEventListener('storage', handleStorage);

    // Broadcast activity to other tabs
    const broadcastActivity = () => {
      localStorage.setItem('session_activity', Date.now().toString());
    };

    document.addEventListener('mousedown', broadcastActivity, { passive: true });

    return () => {
      window.removeEventListener('storage', handleStorage);
      document.removeEventListener('mousedown', broadcastActivity);
    };
  }, [enabled, resetTimer]);

  return {
    showWarning,
    remainingTime,
    resetTimer,
    formatTime: (seconds: number) => {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
  };
}
