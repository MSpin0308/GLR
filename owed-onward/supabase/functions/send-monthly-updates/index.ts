import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

    console.log('Starting monthly client status updates...');

    // Get all active cases
    const { data: activeCases, error: casesError } = await supabaseAdmin
      .from('cases')
      .select(`
        *,
        v_case_financials!inner(
          balance_total,
          total_collected,
          net_to_client,
          balance_principal,
          balance_interest,
          balance_costs
        ),
        profiles!cases_creditor_id_fkey(email, full_name),
        organizations(name)
      `)
      .in('status', ['active', 'legal_action', 'contract_signed']);

    if (casesError) {
      throw casesError;
    }

    console.log(`Found ${activeCases?.length || 0} active cases for monthly updates`);

    const notifications = [];

    // Calculate date range for this month's activities
    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    for (const caseData of activeCases || []) {
      const creditorEmail = caseData.profiles?.email;
      const creditorName = caseData.profiles?.full_name || 'Valued Client';
      const financials = caseData.v_case_financials;

      if (!creditorEmail || !financials) continue;

      // Get this month's activities (non-internal only)
      const { data: monthActivities } = await supabaseAdmin
        .from('case_activities')
        .select('*')
        .eq('case_id', caseData.id)
        .eq('internal_only', false)
        .gte('performed_at', firstDayOfMonth.toISOString());

      const activityCount = monthActivities?.length || 0;

      // Get enforcement actions
      const { data: enforcements } = await supabaseAdmin
        .from('enforcement_actions')
        .select('action_type, status, filed_at')
        .eq('case_id', caseData.id)
        .neq('status', 'draft');

      // Determine next action
      let nextAction = 'Continue monitoring';
      if (caseData.status === 'contract_signed') {
        nextAction = 'Asset research in progress';
      } else if (enforcements && enforcements.length > 0) {
        const activeEnforcement = enforcements.find((e) => e.status === 'active');
        if (activeEnforcement) {
          nextAction = `Monitor ${activeEnforcement.action_type}`;
        } else {
          nextAction = 'Evaluate additional enforcement options';
        }
      }

      // Calculate collection progress
      const collectionPercent = financials.balance_total > 0
        ? ((Number(financials.total_collected) / Number(financials.balance_total)) * 100).toFixed(1)
        : '0.0';

      // Build enforcement summary
      let enforcementSummary = '';
      if (enforcements && enforcements.length > 0) {
        enforcementSummary = '<h3>Active Enforcement Actions</h3><ul>';
        for (const enf of enforcements) {
          enforcementSummary += `<li>${enf.action_type} - ${enf.status} ${enf.filed_at ? `(Filed: ${new Date(enf.filed_at).toLocaleDateString()})` : ''}</li>`;
        }
        enforcementSummary += '</ul>';
      }

      // Send monthly update email
      const { error: notifyError } = await supabaseAdmin.functions.invoke('send-notification', {
        body: {
          user_id: caseData.creditor_id,
          event_type: 'monthly_update',
          subject: `Monthly Update: Case ${caseData.case_number}`,
          body: `
            <h2>Monthly Case Status Update</h2>
            <p>Hi ${creditorName},</p>
            <p>Here's your monthly update for case <strong>${caseData.case_number}</strong> (${caseData.debtor_name}):</p>
            
            <h3>Financial Summary</h3>
            <ul>
              <li><strong>Total Balance:</strong> $${Number(financials.balance_total).toLocaleString()}</li>
              <li><strong>Collected This Period:</strong> $${Number(financials.total_collected).toLocaleString()}</li>
              <li><strong>Your Net Proceeds:</strong> $${Number(financials.net_to_client).toLocaleString()}</li>
              <li><strong>Collection Progress:</strong> ${collectionPercent}%</li>
            </ul>

            <h3>Activity This Month</h3>
            <p>${activityCount} actions taken on your behalf this month.</p>

            ${enforcementSummary}

            <h3>Next Steps</h3>
            <p>${nextAction}</p>

            <p>Questions? Reply to this email or contact your case manager.</p>
            <p>Thank you for trusting us with your judgment recovery.</p>
          `,
          recipient_email: creditorEmail,
          channel: 'email',
          metadata: {
            case_id: caseData.id,
            case_number: caseData.case_number,
            month: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
            activities_count: activityCount,
            balance_total: financials.balance_total,
            collected: financials.total_collected,
          },
        },
      });

      if (notifyError) {
        console.error(`Failed to send update for case ${caseData.id}:`, notifyError);
      } else {
        notifications.push({
          case_number: caseData.case_number,
          creditor_email: creditorEmail,
        });
      }
    }

    console.log(`Sent ${notifications.length} monthly updates`);

    return new Response(
      JSON.stringify({
        success: true,
        sent_at: new Date().toISOString(),
        active_cases: activeCases?.length || 0,
        updates_sent: notifications.length,
        details: notifications,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error in send-monthly-updates:', error);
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
