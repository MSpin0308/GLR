import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Rate limiting constants
const MAX_REQUESTS_PER_IP = 5;
const MAX_REQUESTS_PER_EMAIL = 3;
const RATE_LIMIT_WINDOW_MINUTES = 15;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    const leadData = await req.json();
    
    // Get client IP for rate limiting
    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 
                     req.headers.get('x-real-ip') || 
                     'unknown';

    console.log('Lead submission from IP:', clientIp, 'Email:', leadData.email);

    // Input validation
    if (!leadData.full_name || !leadData.email || !leadData.phone) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Missing required fields: full_name, email, phone',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(leadData.email)) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Invalid email address',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Check for honeypot field (bot detection)
    if (leadData.website || leadData.url) {
      console.log('Honeypot triggered - likely spam');
      return new Response(
        JSON.stringify({
          success: true, // Return success to bot but don't save
          message: 'Thank you for your submission',
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const fifteenMinutesAgo = new Date(Date.now() - RATE_LIMIT_WINDOW_MINUTES * 60 * 1000).toISOString();

    // 1. Check rate limiting by IP
    const { data: ipRateLimit } = await supabaseAdmin
      .from('rate_limits')
      .select('*')
      .eq('resource_type', 'lead_submission_ip')
      .eq('resource_key', clientIp)
      .single();

    if (ipRateLimit && new Date(ipRateLimit.first_attempt_at) > new Date(fifteenMinutesAgo)) {
      if (ipRateLimit.attempt_count >= MAX_REQUESTS_PER_IP) {
        return new Response(
          JSON.stringify({
            success: false,
            error: 'Too many submissions from your IP address. Please try again in 15 minutes.',
          }),
          {
            status: 429,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
      
      await supabaseAdmin
        .from('rate_limits')
        .update({
          attempt_count: ipRateLimit.attempt_count + 1,
          last_attempt_at: new Date().toISOString(),
        })
        .eq('id', ipRateLimit.id);
    } else {
      await supabaseAdmin
        .from('rate_limits')
        .upsert({
          resource_type: 'lead_submission_ip',
          resource_key: clientIp,
          attempt_count: 1,
          first_attempt_at: new Date().toISOString(),
          last_attempt_at: new Date().toISOString(),
        }, { onConflict: 'resource_type,resource_key' });
    }

    // 2. Check rate limiting by email
    const { data: emailRateLimit } = await supabaseAdmin
      .from('rate_limits')
      .select('*')
      .eq('resource_type', 'lead_submission_email')
      .eq('resource_key', leadData.email.toLowerCase())
      .single();

    if (emailRateLimit && new Date(emailRateLimit.first_attempt_at) > new Date(fifteenMinutesAgo)) {
      if (emailRateLimit.attempt_count >= MAX_REQUESTS_PER_EMAIL) {
        return new Response(
          JSON.stringify({
            success: false,
            error: 'Too many submissions with this email. Please try again in 15 minutes.',
          }),
          {
            status: 429,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
      
      await supabaseAdmin
        .from('rate_limits')
        .update({
          attempt_count: emailRateLimit.attempt_count + 1,
          last_attempt_at: new Date().toISOString(),
        })
        .eq('id', emailRateLimit.id);
    } else {
      await supabaseAdmin
        .from('rate_limits')
        .upsert({
          resource_type: 'lead_submission_email',
          resource_key: leadData.email.toLowerCase(),
          attempt_count: 1,
          first_attempt_at: new Date().toISOString(),
          last_attempt_at: new Date().toISOString(),
        }, { onConflict: 'resource_type,resource_key' });
    }

    // Calculate lead score with special handling for exit intent
    const isExitIntent = leadData.page_type === 'exit_intent' || leadData.cta_id === 'exit_intent_popup';
    
    // States we service (for scoring purposes)
    const servicedStates = ['michigan', 'mi', 'minnesota', 'mn', 'wisconsin', 'wi', 'ohio', 'oh', 'indiana', 'in', 'illinois', 'il'];
    const stateNormalized = (leadData.state || '').toLowerCase().trim();
    const isServicedState = servicedStates.includes(stateNormalized);
    
    let leadScore = 0;
    
    if (isExitIntent) {
      // Exit intent leads get a lower base score since they provide minimal info
      leadScore = 3; // Base score for exit intent
      // Don't penalize for missing fields they weren't asked for
      console.log('Exit intent lead - using minimal scoring');
    } else {
      // Normal scoring for other lead types
      // Base score
      leadScore = 5;
      
      // Judgment amount scoring
      if (leadData.judgment_amount) {
        const amount = parseFloat(leadData.judgment_amount.replace(/[^0-9.]/g, ''));
        if (amount >= 50000) leadScore += 5;
        else if (amount >= 20000) leadScore += 4;
        else if (amount >= 10000) leadScore += 3;
        else if (amount >= 5000) leadScore += 2;
        else leadScore += 1;
      }
      
      // State scoring - bonus for serviced states
      if (leadData.state && isServicedState) {
        leadScore += 2;
      }
      
      // Client type scoring
      if (leadData.client_type) {
        const highValueTypes = ['law_firm', 'landlord', 'medical', 'contractor', 'lender'];
        if (highValueTypes.includes(leadData.client_type)) {
          leadScore += 2;
        }
      }
      
      // Recency scoring (judgment date)
      if (leadData.judgment_date) {
        const judgmentDate = new Date(leadData.judgment_date);
        const yearsSince = (Date.now() - judgmentDate.getTime()) / (1000 * 60 * 60 * 24 * 365);
        if (yearsSince <= 1) leadScore += 3;
        else if (yearsSince <= 3) leadScore += 2;
        else if (yearsSince <= 5) leadScore += 1;
      }
    }
    
    // Penalty for non-serviced states (applies to all lead types)
    if (leadData.state && !isServicedState) {
      leadScore = Math.max(1, leadScore - 3);
      console.log('Non-serviced state detected:', leadData.state);
    }

    // 3. Insert lead into database with calculated score
    const { data: insertedLead, error: insertError } = await supabaseAdmin
      .from('leads')
      .insert({
        full_name: leadData.full_name,
        email: leadData.email.toLowerCase(),
        phone: leadData.phone,
        state: leadData.state,
        judgment_amount: leadData.judgment_amount,
        judgment_date: leadData.judgment_date,
        debtor_name: leadData.debtor_name,
        case_details: isExitIntent && !leadData.case_details ? 'Requested free assessment via exit popup' : leadData.case_details,
        client_type: leadData.client_type,
        page_path: leadData.page_path,
        page_type: leadData.page_type,
        cta_id: leadData.cta_id,
        session_id: leadData.session_id,
        ft_source: leadData.ft_source,
        ft_medium: leadData.ft_medium,
        ft_campaign: leadData.ft_campaign,
        ft_content: leadData.ft_content,
        ft_term: leadData.ft_term,
        ft_landing_path: leadData.ft_landing_path,
        ft_referrer_domain: leadData.ft_referrer_domain,
        ft_timestamp: leadData.ft_timestamp,
        lt_source: leadData.lt_source,
        lt_medium: leadData.lt_medium,
        lt_campaign: leadData.lt_campaign,
        lt_content: leadData.lt_content,
        lt_term: leadData.lt_term,
        lt_page_path: leadData.lt_page_path,
        lt_referrer_domain: leadData.lt_referrer_domain,
        lt_timestamp: leadData.lt_timestamp,
        gclid: leadData.gclid,
        fbclid: leadData.fbclid,
        user_agent: leadData.user_agent,
        tz: leadData.tz,
        screen_size: leadData.screen_size,
        lead_score: leadScore,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Lead insertion error:', insertError);
      throw insertError;
    }

    // 4. Log submission
    await supabaseAdmin.from('audit_log').insert({
      action: 'lead_submitted',
      entity_type: 'leads',
      entity_id: insertedLead.id,
      new_values: {
        email: leadData.email,
        ip_address: clientIp,
        timestamp: new Date().toISOString(),
      },
    });

    console.log('Lead submitted successfully:', insertedLead.id);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Lead submitted successfully',
        lead_id: insertedLead.id,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error submitting lead:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});