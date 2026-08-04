import { useEffect } from 'react';
import { initTracking, trackCTAClick, getAttributionData } from '@/lib/tracking';

/**
 * Hook to initialize tracking on component mount
 */
export function useTracking(pageType?: string, clientType?: string) {
  useEffect(() => {
    initTracking();
    
    // Set page type and client type on body for global access
    if (pageType) {
      document.body.dataset.pageType = pageType;
    }
    if (clientType) {
      document.body.dataset.clientType = clientType;
    }
  }, [pageType, clientType]);

  return {
    trackCTA: trackCTAClick,
    getAttribution: () => getAttributionData(pageType, clientType),
  };
}
