import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch active alert configurations
    const { data: alertConfigs, error: configError } = await supabase
      .from('alert_configs')
      .select('*')
      .eq('is_active', true);

    if (configError) throw configError;

    // Fetch current conversion funnel data
    const { data: funnelData, error: funnelError } = await supabase
      .from('v_conversion_funnel')
      .select('*')
      .single();

    if (funnelError) throw funnelError;

    const triggeredAlerts = [];

    for (const config of alertConfigs || []) {
      let metricValue: number = 0;
      
      switch (config.metric_type) {
        case 'cta_to_view':
          metricValue = funnelData.cta_to_view_rate;
          break;
        case 'view_to_submit':
          metricValue = funnelData.view_to_submit_rate;
          break;
        case 'submit_to_qualified':
          metricValue = funnelData.submit_to_qualified_rate;
          break;
        case 'qualified_to_collected':
          metricValue = funnelData.qualified_to_collected_rate;
          break;
        default:
          continue;
      }

      const shouldAlert = 
        (config.threshold_operator === 'less_than' && metricValue < config.threshold_value) ||
        (config.threshold_operator === 'greater_than' && metricValue > config.threshold_value);

      if (shouldAlert) {
        const alertMessage = `⚠️ Alert: ${config.alert_name} - Current: ${metricValue}%, Threshold: ${config.threshold_value}%`;
        
        // Insert alert history
        await supabase.from('alert_history').insert({
          alert_config_id: config.id,
          metric_value: metricValue,
          threshold_value: config.threshold_value,
          alert_message: alertMessage,
          metadata: { funnel_data: funnelData }
        });

        // Send notifications (email, etc.)
        for (const email of config.recipient_emails || []) {
          await supabase.from('notifications').insert({
            user_id: null, // System notification
            recipient_email: email,
            channel: 'email',
            event_type: 'conversion_alert',
            subject: `Conversion Alert: ${config.alert_name}`,
            body: alertMessage,
            metadata: {
              metric_type: config.metric_type,
              metric_value: metricValue,
              threshold_value: config.threshold_value
            }
          });
        }

        triggeredAlerts.push({
          alert_name: config.alert_name,
          metric_value: metricValue,
          threshold_value: config.threshold_value
        });
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        alerts_checked: alertConfigs?.length || 0,
        alerts_triggered: triggeredAlerts.length,
        triggered_alerts: triggeredAlerts
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error checking alerts:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});