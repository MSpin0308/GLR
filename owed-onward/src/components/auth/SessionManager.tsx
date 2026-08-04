import { useEffect } from "react";
import { useSessionTimeout } from "@/hooks/useSessionTimeout";
import { supabase } from "@/integrations/supabase/client";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface SessionManagerProps {
  children: React.ReactNode;
  enabled?: boolean;
  timeoutMinutes?: number;
}

export function SessionManager({ 
  children, 
  enabled = true,
  timeoutMinutes = 30 
}: SessionManagerProps) {
  const { showWarning, remainingTime, resetTimer, formatTime } = useSessionTimeout({
    timeoutMinutes,
    warningMinutes: timeoutMinutes - 5,
    enabled,
  });

  // Update session activity on the backend periodically (non-blocking, silent)
  useEffect(() => {
    if (!enabled) return;

    const updateActivity = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session) {
          // Use AbortController for timeout and make this completely non-blocking
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
          
          fetch(
            `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/check-login`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
              },
              body: JSON.stringify({
                action: "update-activity",
                userId: session.user.id,
                sessionToken: session.access_token.slice(-20) // Use last 20 chars as identifier
              }),
              signal: controller.signal,
            }
          )
          .catch(() => {
            // Silently ignore errors - this is a background activity update
            // and should never affect the user experience
          })
          .finally(() => clearTimeout(timeoutId));
        }
      } catch {
        // Silently ignore - session activity updates are non-critical
      }
    };

    // Update activity every 5 minutes
    const interval = setInterval(updateActivity, 5 * 60 * 1000);
    
    // Initial update (delayed slightly to not block app startup)
    const initialTimeout = setTimeout(updateActivity, 2000);

    return () => {
      clearInterval(interval);
      clearTimeout(initialTimeout);
    };
  }, [enabled]);

  return (
    <>
      {children}
      
      <AlertDialog open={showWarning}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Session Expiring Soon</AlertDialogTitle>
            <AlertDialogDescription>
              Your session will expire in {formatTime(remainingTime)} due to inactivity. 
              Click the button below to stay signed in.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={resetTimer}>
              Stay Signed In
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
