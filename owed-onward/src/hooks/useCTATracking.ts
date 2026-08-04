import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface CTAClickEvent {
  cta_id: string;
  variant?: string;
  page_path: string;
  session_id?: string;
  user_agent?: string;
  client_type?: string;
}

export const useCTATracking = () => {
  useEffect(() => {
    // Initialize session tracking
    const sessionId = sessionStorage.getItem('session_id') || 
      `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('session_id', sessionId);
  }, []);

  const trackCTAClick = async (ctaId: string, variant?: string, metadata?: Record<string, any>) => {
    try {
      const sessionId = sessionStorage.getItem('session_id');
      const pagePath = window.location.pathname;
      const userAgent = navigator.userAgent;

      const event: CTAClickEvent = {
        cta_id: ctaId,
        variant: variant || 'default',
        page_path: pagePath,
        session_id: sessionId || undefined,
        user_agent: userAgent,
        ...metadata,
      };

      // Track in database
      await supabase.from('cta_tracking').insert({
        cta_id: event.cta_id,
        variant: event.variant,
        page_path: event.page_path,
        session_id: event.session_id,
        metadata: {
          user_agent: event.user_agent,
          ...metadata,
        },
        clicked_at: new Date().toISOString(),
      });

      // Also track in localStorage for immediate analytics
      const existing = JSON.parse(localStorage.getItem('cta_clicks') || '[]');
      existing.push({
        ...event,
        timestamp: Date.now(),
      });
      localStorage.setItem('cta_clicks', JSON.stringify(existing.slice(-100))); // Keep last 100

      console.log('CTA tracked:', event);
    } catch (error) {
      console.error('Error tracking CTA:', error);
    }
  };

  const trackConversion = async (ctaId: string, conversionType: string, value?: number) => {
    try {
      const sessionId = sessionStorage.getItem('session_id');
      
      await supabase.from('cta_conversions').insert({
        cta_id: ctaId,
        session_id: sessionId,
        conversion_type: conversionType,
        conversion_value: value,
        converted_at: new Date().toISOString(),
      });

      console.log('Conversion tracked:', { ctaId, conversionType, value });
    } catch (error) {
      console.error('Error tracking conversion:', error);
    }
  };

  return { trackCTAClick, trackConversion };
};
