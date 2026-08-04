import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log('Starting debtor re-check scheduler...');

    const now = new Date().toISOString();
    let totalChecked = 0;
    let totalAlerts = 0;

    // Query schedules due for employment check
    const { data: employmentDue, error: empError } = await supabase
      .from('debtor_monitoring_schedules')
      .select('*, cases(id, debtor_name, debtor_city, debtor_state)')
      .eq('status', 'active')
      .lt('next_employment_check', now);

    if (empError) throw empError;

    console.log(`Found ${employmentDue?.length || 0} cases due for employment check`);

    // Process employment checks
    for (const schedule of employmentDue || []) {
      try {
        console.log(`Running employment search for case ${schedule.case_id}`);
        
        // Get leads before search
        const { data: leadsBefore } = await supabase
          .from('debtor_intelligence_leads')
          .select('*')
          .eq('case_id', schedule.case_id)
          .eq('lead_type', 'employment')
          .order('confidence_score', { ascending: false });

        // Run employment search
        const { data: searchResult, error: searchError } = await supabase.functions.invoke(
          'osint-employment-search',
          { body: { case_id: schedule.case_id } }
        );

        if (searchError) {
          console.error(`Employment search failed for ${schedule.case_id}:`, searchError);
          continue;
        }

        // Get leads after search
        const { data: leadsAfter } = await supabase
          .from('debtor_intelligence_leads')
          .select('*')
          .eq('case_id', schedule.case_id)
          .eq('lead_type', 'employment')
          .order('confidence_score', { ascending: false });

        // Check for new employers
        const newLeads = (leadsAfter || []).filter(after => 
          !(leadsBefore || []).some(before => 
            before.data?.employer_name === after.data?.employer_name
          )
        );

        // Check for significant confidence changes
        const confidenceChanges = (leadsAfter || []).filter(after => {
          const before = (leadsBefore || []).find(b => 
            b.data?.employer_name === after.data?.employer_name
          );
          return before && Math.abs(after.confidence_score - before.confidence_score) >= 0.20;
        });

        // Create alerts for new findings
        for (const lead of newLeads) {
          await supabase.from('debtor_alerts').insert({
            case_id: schedule.case_id,
            alert_type: 'new_employer_found',
            alert_message: `New employer found: ${lead.data?.employer_name} (${(lead.confidence_score * 100).toFixed(0)}% confidence)`,
            lead_id: lead.id,
          });
          totalAlerts++;
        }

        for (const lead of confidenceChanges) {
          const before = (leadsBefore || []).find(b => 
            b.data?.employer_name === lead.data?.employer_name
          );
          await supabase.from('debtor_alerts').insert({
            case_id: schedule.case_id,
            alert_type: 'confidence_changed',
            alert_message: `Confidence updated for ${lead.data?.employer_name}: ${(before!.confidence_score * 100).toFixed(0)}% → ${(lead.confidence_score * 100).toFixed(0)}%`,
            lead_id: lead.id,
          });
          totalAlerts++;
        }

        // Update schedule
        await supabase
          .from('debtor_monitoring_schedules')
          .update({
            last_osint_employment_run: now,
            next_employment_check: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          })
          .eq('id', schedule.id);

        totalChecked++;
      } catch (error) {
        console.error(`Error processing case ${schedule.case_id}:`, error);
      }
    }

    // Query schedules due for address check
    const { data: addressDue, error: addrError } = await supabase
      .from('debtor_monitoring_schedules')
      .select('*, cases(id, debtor_name, debtor_city, debtor_state)')
      .eq('status', 'active')
      .lt('next_address_check', now);

    if (addrError) throw addrError;

    console.log(`Found ${addressDue?.length || 0} cases due for address check`);

    // Process address checks
    for (const schedule of addressDue || []) {
      try {
        console.log(`Running address search for case ${schedule.case_id}`);
        
        const { data: leadsBefore } = await supabase
          .from('debtor_intelligence_leads')
          .select('*')
          .eq('case_id', schedule.case_id)
          .eq('lead_type', 'address')
          .order('confidence_score', { ascending: false });

        const { data: searchResult, error: searchError } = await supabase.functions.invoke(
          'osint-address-search',
          { body: { case_id: schedule.case_id } }
        );

        if (searchError) {
          console.error(`Address search failed for ${schedule.case_id}:`, searchError);
          continue;
        }

        const { data: leadsAfter } = await supabase
          .from('debtor_intelligence_leads')
          .select('*')
          .eq('case_id', schedule.case_id)
          .eq('lead_type', 'address')
          .order('confidence_score', { ascending: false });

        const newLeads = (leadsAfter || []).filter(after => 
          !(leadsBefore || []).some(before => 
            before.data?.address === after.data?.address
          )
        );

        for (const lead of newLeads) {
          await supabase.from('debtor_alerts').insert({
            case_id: schedule.case_id,
            alert_type: 'new_address_found',
            alert_message: `New address found: ${lead.data?.address} (${(lead.confidence_score * 100).toFixed(0)}% confidence)`,
            lead_id: lead.id,
          });
          totalAlerts++;
        }

        await supabase
          .from('debtor_monitoring_schedules')
          .update({
            last_osint_address_run: now,
            next_address_check: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
          })
          .eq('id', schedule.id);

        totalChecked++;
      } catch (error) {
        console.error(`Error processing case ${schedule.case_id}:`, error);
      }
    }

    // Query schedules due for social check (90 days)
    const { data: socialDue, error: socialError } = await supabase
      .from('debtor_monitoring_schedules')
      .select('*, cases(id, debtor_name)')
      .eq('status', 'active')
      .lt('next_social_check', now);

    if (socialError) throw socialError;

    console.log(`Found ${socialDue?.length || 0} cases due for social check`);

    // Process social checks
    for (const schedule of socialDue || []) {
      try {
        await supabase.functions.invoke('osint-social-search', {
          body: { case_id: schedule.case_id }
        });

        await supabase
          .from('debtor_monitoring_schedules')
          .update({
            last_osint_social_run: now,
            next_social_check: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
          })
          .eq('id', schedule.id);

        totalChecked++;
      } catch (error) {
        console.error(`Error processing social check for ${schedule.case_id}:`, error);
      }
    }

    // Check for cases needing paid service alerts (180 days)
    const { data: paidServiceDue } = await supabase
      .from('debtor_monitoring_schedules')
      .select('*, cases(id, case_number, debtor_name)')
      .eq('status', 'active')
      .lt('last_paid_service_run', new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString());

    for (const schedule of paidServiceDue || []) {
      await supabase.from('debtor_alerts').insert({
        case_id: schedule.case_id,
        alert_type: 'paid_service_recommended',
        alert_message: `No paid service check in 180 days. Consider running TLO/Accurint/Work Number for fresh data.`,
      });
      totalAlerts++;
    }

    // Check for long-term dormant cases (365 days)
    const { data: dormantCases } = await supabase
      .from('debtor_monitoring_schedules')
      .select('*, cases(id, case_number, debtor_name)')
      .eq('status', 'active')
      .lt('created_at', new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString());

    for (const schedule of dormantCases || []) {
      // Check if alert already exists
      const { data: existingAlert } = await supabase
        .from('debtor_alerts')
        .select('id')
        .eq('case_id', schedule.case_id)
        .eq('alert_type', 'long_term_dormant')
        .is('read_at', null)
        .single();

      if (!existingAlert) {
        await supabase.from('debtor_alerts').insert({
          case_id: schedule.case_id,
          alert_type: 'long_term_dormant',
          alert_message: `Case dormant for 365+ days. Manual review recommended.`,
        });
        totalAlerts++;
      }
    }

    console.log(`Recheck scheduler complete. Checked: ${totalChecked}, Alerts: ${totalAlerts}`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        cases_checked: totalChecked,
        alerts_created: totalAlerts,
        timestamp: now
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in debtor-recheck-scheduler:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
