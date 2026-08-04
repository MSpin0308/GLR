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

    console.log('Starting weekly renewal check...');

    // Calculate date 60 days from now
    const sixtyDaysFromNow = new Date();
    sixtyDaysFromNow.setDate(sixtyDaysFromNow.getDate() + 60);

    // Find enforcement actions with renewals due within 60 days
    const { data: expiringActions, error: queryError } = await supabaseAdmin
      .from('enforcement_actions')
      .select(`
        *,
        cases!inner(
          case_number,
          assigned_staff_id,
          profiles!cases_assigned_staff_id_fkey(email, full_name)
        )
      `)
      .eq('status', 'active')
      .not('renewal_due_date', 'is', null)
      .lte('renewal_due_date', sixtyDaysFromNow.toISOString().split('T')[0]);

    if (queryError) {
      throw queryError;
    }

    console.log(`Found ${expiringActions?.length || 0} actions expiring within 60 days`);

    const notifications = [];

    // Create notifications for each expiring action
    for (const action of expiringActions || []) {
      const daysUntilExpiry = Math.floor(
        (new Date(action.renewal_due_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );

      const staffEmail = action.cases.profiles?.email;
      const staffName = action.cases.profiles?.full_name || 'Staff Member';

      if (staffEmail) {
        // Send notification to assigned staff
        const { error: notifyError } = await supabaseAdmin.functions.invoke('send-notification', {
          body: {
            user_id: action.cases.assigned_staff_id,
            event_type: 'renewal_reminder',
            subject: `⚠️ Renewal Required: ${action.action_type} expires in ${daysUntilExpiry} days`,
            body: `
              <h2>Action Required: Renewal Due</h2>
              <p>Hi ${staffName},</p>
              <p>The following enforcement action requires renewal:</p>
              <ul>
                <li><strong>Case:</strong> ${action.cases.case_number}</li>
                <li><strong>Action Type:</strong> ${action.action_type}</li>
                <li><strong>Expires:</strong> ${new Date(action.renewal_due_date).toLocaleDateString()}</li>
                <li><strong>Days Remaining:</strong> ${daysUntilExpiry}</li>
              </ul>
              <p><strong>Next Steps:</strong></p>
              <ol>
                <li>Review case file and enforcement documents</li>
                <li>Generate renewal paperwork</li>
                <li>File with court before expiration date</li>
                <li>Update enforcement action status after filing</li>
              </ol>
              <p>Please file the renewal ASAP to avoid lapse in enforcement.</p>
            `,
            recipient_email: staffEmail,
            channel: 'email',
            metadata: {
              case_id: action.case_id,
              enforcement_action_id: action.id,
              renewal_due_date: action.renewal_due_date,
              days_until_expiry: daysUntilExpiry,
            },
          },
        });

        if (notifyError) {
          console.error(`Failed to send notification for action ${action.id}:`, notifyError);
        } else {
          notifications.push({
            action_id: action.id,
            case_number: action.cases.case_number,
            days_until_expiry: daysUntilExpiry,
          });
        }

        // Create staff task/activity
        await supabaseAdmin.from('case_activities').insert({
          case_id: action.case_id,
          activity_type: 'RenewalReminder',
          description: `Renewal reminder sent for ${action.action_type} (expires ${new Date(action.renewal_due_date).toLocaleDateString()})`,
          outcome: `${daysUntilExpiry} days until expiration`,
          related_enforcement_id: action.id,
          performed_by: null, // System-generated
          internal_only: true,
        });
      }
    }

    console.log(`Sent ${notifications.length} renewal reminder notifications`);

    return new Response(
      JSON.stringify({
        success: true,
        checked_at: new Date().toISOString(),
        expiring_actions: expiringActions?.length || 0,
        notifications_sent: notifications.length,
        details: notifications,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error in check-renewals:', error);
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
