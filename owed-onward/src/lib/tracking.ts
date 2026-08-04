/**
 * Attribution & Tracking Utilities
 * Handles first-touch and last-touch attribution tracking
 */

export interface FirstTouchData {
  ft_source: string;
  ft_medium: string;
  ft_campaign: string;
  ft_content: string;
  ft_term: string;
  ft_landing_path: string;
  ft_referrer_domain: string;
  ft_timestamp: string;
  gclid: string;
  fbclid: string;
}

export interface LastTouchData {
  lt_source: string;
  lt_medium: string;
  lt_campaign: string;
  lt_content: string;
  lt_term: string;
  lt_page_path: string;
  lt_referrer_domain: string;
  lt_timestamp: string;
  gclid: string;
  fbclid: string;
}

export interface AttributionData extends FirstTouchData, LastTouchData {
  session_id: string;
  page_path: string;
  page_type: string;
  client_type: string;
  cta_id: string;
  user_agent: string;
  tz: string;
  screen_size: string;
}

const FT_PREFIX = 'ft_';
const SESSION_KEY = 'session_id';
const LAST_CTA_KEY = '__lastCtaClicked';

/**
 * Get query parameter value
 */
function getQueryParam(key: string): string {
  const params = new URLSearchParams(window.location.search);
  return params.get(key) || '';
}

/**
 * Get referrer domain
 */
function getReferrerDomain(): string {
  if (!document.referrer) return '(direct)';
  try {
    return new URL(document.referrer).hostname;
  } catch {
    return '(direct)';
  }
}

/**
 * Initialize first-touch tracking (call once on page load)
 */
export function initFirstTouch(): void {
  const ls = window.localStorage;
  
  // Only set first-touch if not already set
  if (!ls.getItem(`${FT_PREFIX}timestamp`)) {
    const now = new Date().toISOString();
    const ref = getReferrerDomain();
    
    ls.setItem(`${FT_PREFIX}timestamp`, now);
    ls.setItem(`${FT_PREFIX}landing_path`, window.location.pathname);
    ls.setItem(`${FT_PREFIX}referrer_domain`, ref);
    
    // Store UTM parameters
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid'].forEach(key => {
      const value = getQueryParam(key);
      const storageKey = `${FT_PREFIX}${key.replace('utm_', '')}`;
      ls.setItem(storageKey, value);
    });
  }
  
  // Initialize session ID if not present
  if (!ls.getItem(SESSION_KEY)) {
    ls.setItem(SESSION_KEY, crypto.randomUUID());
  }
}

/**
 * Get first-touch attribution data
 */
export function getFirstTouchData(): FirstTouchData {
  const ls = window.localStorage;
  
  return {
    ft_source: ls.getItem(`${FT_PREFIX}source`) || '',
    ft_medium: ls.getItem(`${FT_PREFIX}medium`) || '',
    ft_campaign: ls.getItem(`${FT_PREFIX}campaign`) || '',
    ft_content: ls.getItem(`${FT_PREFIX}content`) || '',
    ft_term: ls.getItem(`${FT_PREFIX}term`) || '',
    ft_landing_path: ls.getItem(`${FT_PREFIX}landing_path`) || '',
    ft_referrer_domain: ls.getItem(`${FT_PREFIX}referrer_domain`) || '(direct)',
    ft_timestamp: ls.getItem(`${FT_PREFIX}timestamp`) || '',
    gclid: ls.getItem(`${FT_PREFIX}gclid`) || '',
    fbclid: ls.getItem(`${FT_PREFIX}fbclid`) || '',
  };
}

/**
 * Get last-touch attribution data (current page visit)
 */
export function getLastTouchData(): LastTouchData {
  const now = new Date().toISOString();
  const ref = getReferrerDomain();
  
  return {
    lt_source: getQueryParam('utm_source'),
    lt_medium: getQueryParam('utm_medium'),
    lt_campaign: getQueryParam('utm_campaign'),
    lt_content: getQueryParam('utm_content'),
    lt_term: getQueryParam('utm_term'),
    lt_page_path: window.location.pathname,
    lt_referrer_domain: ref,
    lt_timestamp: now,
    gclid: getQueryParam('gclid'),
    fbclid: getQueryParam('fbclid'),
  };
}

/**
 * Get complete attribution data for form submission
 */
export function getAttributionData(
  pageType: string = '',
  clientType: string = ''
): AttributionData {
  const ls = window.localStorage;
  
  return {
    ...getFirstTouchData(),
    ...getLastTouchData(),
    session_id: ls.getItem(SESSION_KEY) || '',
    page_path: window.location.pathname,
    page_type: pageType,
    client_type: clientType,
    cta_id: (window as any)[LAST_CTA_KEY] || '',
    user_agent: navigator.userAgent,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    screen_size: `${window.screen.width}x${window.screen.height}`,
  };
}

/**
 * Track CTA click
 */
export function trackCTAClick(ctaId: string): void {
  (window as any)[LAST_CTA_KEY] = ctaId;
  
  // Send to database
  trackEvent('cta_click', {
    cta_id: ctaId,
    page_path: window.location.pathname,
    page_type: document.body.dataset.pageType || '',
    client_type: document.body.dataset.clientType || '',
  });
  
  // Fire analytics event
  if (typeof window !== 'undefined' && (window as any).gtag) {
    (window as any).gtag('event', 'cta_click', {
      cta_id: ctaId,
      page_path: window.location.pathname,
    });
  }
}

/**
 * Track form view
 */
export function trackFormView(): void {
  trackEvent('form_view', {
    page_path: window.location.pathname,
  });
}

/**
 * Send tracking event to database
 */
async function trackEvent(eventType: string, eventData: Record<string, any> = {}): Promise<void> {
  try {
    const ls = window.localStorage;
    const sessionId = ls.getItem(SESSION_KEY) || '';
    
    // Don't import supabase client at top level to avoid circular dependencies
    const { supabase } = await import('@/integrations/supabase/client');
    
    await supabase.from('tracking_events').insert({
      session_id: sessionId,
      event_type: eventType,
      event_data: eventData,
      page_path: eventData.page_path || window.location.pathname,
      cta_id: eventData.cta_id || null,
      client_type: eventData.client_type || null,
      page_type: eventData.page_type || null,
      user_agent: navigator.userAgent,
    });
  } catch (error) {
    console.error('Failed to track event:', error);
  }
}

/**
 * Initialize tracking on page load
 */
export function initTracking(): void {
  initFirstTouch();
  
  // Add click listeners to all CTAs with data-cta-id
  document.querySelectorAll('[data-cta-id]').forEach(el => {
    el.addEventListener('click', () => {
      const ctaId = el.getAttribute('data-cta-id');
      if (ctaId) trackCTAClick(ctaId);
    });
  });
}
