import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface TriggerNotificationRequest {
  event_type: 'case_accepted' | 'research_completed' | 'enforcement_filed' | 'payment_received' | 'case_closed' | 'high_value_lead' | 'case_resubmitted';
  case_id?: string;
  payment_id?: string;
  enforcement_action_id?: string;
  lead_id?: string;
  metadata?: Record<string, any>;
}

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

    const request: TriggerNotificationRequest = await req.json();
    console.log('Processing notification trigger:', request.event_type);

    let notificationsSent = 0;

    switch (request.event_type) {
      case 'case_accepted': {
        if (!request.case_id) throw new Error('case_id required for case_accepted event');

        const { data: caseData } = await supabaseAdmin
          .from('cases')
          .select('*, profiles!cases_creditor_id_fkey(email, full_name)')
          .eq('id', request.case_id)
          .single();

        if (caseData && caseData.profiles?.email) {
          await supabaseAdmin.functions.invoke('send-notification', {
            body: {
              user_id: caseData.creditor_id,
              event_type: 'case_accepted',
              subject: `✅ Your case is now active: ${caseData.case_number}`,
              body: `
                <h2>Case Accepted & Activated</h2>
                <p>Hi ${caseData.profiles.full_name || 'Valued Client'},</p>
                <p>Great news! We've accepted your case and begun working on recovery.</p>
                <ul>
                  <li><strong>Case Number:</strong> ${caseData.case_number}</li>
                  <li><strong>Debtor:</strong> ${caseData.debtor_name}</li>
                  <li><strong>Judgment Amount:</strong> $${Number(caseData.original_judgment_amount).toLocaleString()}</li>
                </ul>
                <p><strong>Next Steps:</strong></p>
                <ol>
                  <li>Asset research and debtor location verification</li>
                  <li>Enforcement strategy development</li>
                  <li>Court filings (if assets located)</li>
                </ol>
                <p>Track your case progress at any time through your client portal.</p>
              `,
              recipient_email: caseData.profiles.email,
              channel: 'email',
              metadata: { case_id: caseData.id, case_number: caseData.case_number },
            },
          });
          notificationsSent++;
        }
        break;
      }

      case 'research_completed': {
        if (!request.case_id) throw new Error('case_id required for research_completed event');

        const { data: caseData } = await supabaseAdmin
          .from('cases')
          .select('*, profiles!cases_creditor_id_fkey(email, full_name)')
          .eq('id', request.case_id)
          .single();

        const assetType = request.metadata?.asset_type || 'information';

        if (caseData && caseData.profiles?.email) {
          await supabaseAdmin.functions.invoke('send-notification', {
            body: {
              user_id: caseData.creditor_id,
              event_type: 'research_completed',
              subject: `📍 Update: Debtor information located - ${caseData.case_number}`,
              body: `
                <h2>Research Update</h2>
                <p>Hi ${caseData.profiles.full_name || 'Valued Client'},</p>
                <p>We've successfully located ${assetType} for ${caseData.debtor_name}.</p>
                <p><strong>Next Steps:</strong> Our team is evaluating the best enforcement strategy based on this information. We'll keep you updated on our progress.</p>
                <p>View full case details in your client portal.</p>
              `,
              recipient_email: caseData.profiles.email,
              channel: 'email',
              metadata: { case_id: caseData.id, asset_type: assetType },
            },
          });
          notificationsSent++;
        }
        break;
      }

      case 'enforcement_filed': {
        if (!request.enforcement_action_id) throw new Error('enforcement_action_id required');

        const { data: enforcement } = await supabaseAdmin
          .from('enforcement_actions')
          .select(`
            *,
            cases!inner(
              case_number,
              debtor_name,
              creditor_id,
              profiles!cases_creditor_id_fkey(email, full_name)
            )
          `)
          .eq('id', request.enforcement_action_id)
          .single();

        if (enforcement && enforcement.cases.profiles?.email) {
          const estimatedTimeline = enforcement.action_type === 'wage_garnishment' ? '2-4 weeks' : '4-6 weeks';

          await supabaseAdmin.functions.invoke('send-notification', {
            body: {
              user_id: enforcement.cases.creditor_id,
              event_type: 'enforcement_filed',
              subject: `⚖️ Legal action filed: ${enforcement.action_type} - ${enforcement.cases.case_number}`,
              body: `
                <h2>Enforcement Action Filed</h2>
                <p>Hi ${enforcement.cases.profiles.full_name || 'Valued Client'},</p>
                <p>We've filed a <strong>${enforcement.action_type}</strong> with ${enforcement.metadata?.court_name || 'the court'} on ${new Date(enforcement.court_filing_date || enforcement.filed_at || '').toLocaleDateString()}.</p>
                <ul>
                  <li><strong>Case:</strong> ${enforcement.cases.case_number}</li>
                  <li><strong>Debtor:</strong> ${enforcement.cases.debtor_name}</li>
                  <li><strong>Action Type:</strong> ${enforcement.action_type}</li>
                  <li><strong>Filing Date:</strong> ${new Date(enforcement.court_filing_date || enforcement.filed_at || '').toLocaleDateString()}</li>
                </ul>
                <p><strong>Expected Timeline:</strong> ${estimatedTimeline}</p>
                <p>We'll notify you as soon as collection begins.</p>
              `,
              recipient_email: enforcement.cases.profiles.email,
              channel: 'email',
              metadata: { 
                case_id: enforcement.case_id,
                enforcement_action_id: enforcement.id,
                action_type: enforcement.action_type
              },
            },
          });
          notificationsSent++;
        }
        break;
      }

      case 'payment_received': {
        if (!request.payment_id) throw new Error('payment_id required for payment_received event');

        const { data: payment } = await supabaseAdmin
          .from('payments')
          .select(`
            *,
            cases!inner(
              case_number,
              debtor_name,
              creditor_id,
              commission_rate_snapshot,
              profiles!cases_creditor_id_fkey(email, full_name)
            )
          `)
          .eq('id', request.payment_id)
          .single();

        if (payment && payment.cases.profiles?.email) {
          const commissionRate = payment.cases.commission_rate_snapshot || 0.25;
          const grossAmount = Number(payment.amount);
          const allocatedToCosts = Number(payment.allocated_to_costs || 0);
          const netAfterCosts = grossAmount - allocatedToCosts;
          const commission = netAfterCosts * commissionRate;
          const netToClient = netAfterCosts - commission;

          await supabaseAdmin.functions.invoke('send-notification', {
            body: {
              user_id: payment.cases.creditor_id,
              event_type: 'payment_received',
              subject: `💰 Payment received: $${grossAmount.toLocaleString()} - ${payment.cases.case_number}`,
              body: `
                <h2>Payment Received</h2>
                <p>Hi ${payment.cases.profiles.full_name || 'Valued Client'},</p>
                <p>Great news! The debtor (${payment.cases.debtor_name}) paid <strong>$${grossAmount.toLocaleString()}</strong> on ${new Date(payment.payment_date || payment.created_at).toLocaleDateString()}.</p>
                
                <h3>Payment Breakdown</h3>
                <ul>
                  <li><strong>Gross Payment:</strong> $${grossAmount.toLocaleString()}</li>
                  <li><strong>Less: Cost Recovery:</strong> -$${allocatedToCosts.toLocaleString()}</li>
                  <li><strong>Less: Commission (${(commissionRate * 100).toFixed(0)}%):</strong> -$${commission.toLocaleString()}</li>
                  <li><strong>Your Net Proceeds:</strong> $${netToClient.toLocaleString()}</li>
                </ul>
                
                <p>Your proceeds will be included in the next payout statement.</p>
                <p>View full payment details in your client portal.</p>
              `,
              recipient_email: payment.cases.profiles.email,
              channel: 'email',
              metadata: {
                case_id: payment.case_id,
                payment_id: payment.id,
                amount: grossAmount,
                net_to_client: netToClient,
              },
            },
          });
          notificationsSent++;
        }
        break;
      }

      case 'case_closed': {
        if (!request.case_id) throw new Error('case_id required for case_closed event');

        const { data: caseData } = await supabaseAdmin
          .from('cases')
          .select(`
            *,
            profiles!cases_creditor_id_fkey(email, full_name),
            v_case_financials!inner(
              total_collected,
              net_to_client
            )
          `)
          .eq('id', request.case_id)
          .single();

        if (caseData && caseData.profiles?.email) {
          const financials = caseData.v_case_financials;
          const finalRemittance = Number(financials.net_to_client || 0);

          await supabaseAdmin.functions.invoke('send-notification', {
            body: {
              user_id: caseData.creditor_id,
              event_type: 'case_closed',
              subject: `✓ Case closed: ${caseData.case_number}`,
              body: `
                <h2>Case Successfully Closed</h2>
                <p>Hi ${caseData.profiles.full_name || 'Valued Client'},</p>
                <p>We've successfully completed case <strong>${caseData.case_number}</strong> (${caseData.debtor_name}).</p>
                
                <h3>Final Summary</h3>
                <ul>
                  <li><strong>Total Collected:</strong> $${Number(financials.total_collected).toLocaleString()}</li>
                  <li><strong>Your Final Remittance:</strong> $${finalRemittance.toLocaleString()}</li>
                </ul>
                
                <p>Thank you for trusting us with your judgment recovery. We look forward to working with you on future cases.</p>
                <p><strong>Have more judgments to recover?</strong> Submit them through your client portal.</p>
              `,
              recipient_email: caseData.profiles.email,
              channel: 'email',
              metadata: {
                case_id: caseData.id,
                case_number: caseData.case_number,
                total_collected: financials.total_collected,
                net_to_client: financials.net_to_client,
              },
            },
          });
          notificationsSent++;
        }
        break;
      }

      case 'high_value_lead': {
        if (!request.lead_id) throw new Error('lead_id required for high_value_lead event');

        const { data: lead } = await supabaseAdmin
          .from('leads')
          .select('*')
          .eq('id', request.lead_id)
          .single();

        if (lead) {
          // Notify all admin/staff users
          const { data: staffUsers } = await supabaseAdmin
            .from('user_roles')
            .select('user_id, profiles!inner(email, full_name)')
            .in('role', ['admin', 'staff']);

          for (const staff of staffUsers || []) {
            const staffProfile = staff.profiles as any;
            if (staffProfile?.email) {
              await supabaseAdmin.functions.invoke('send-notification', {
                body: {
                  user_id: staff.user_id,
                  event_type: 'high_value_lead',
                  subject: `🎯 High-Priority Lead: ${lead.full_name} ($${lead.judgment_amount})`,
                  body: `
                    <h2>High-Priority Lead Alert</h2>
                    <p>Hi ${staffProfile.full_name || 'Team'},</p>
                    <p>A high-value lead has just been submitted:</p>
                    <ul>
                      <li><strong>Name:</strong> ${lead.full_name}</li>
                      <li><strong>Email:</strong> ${lead.email}</li>
                      <li><strong>Phone:</strong> ${lead.phone}</li>
                      <li><strong>Judgment Amount:</strong> $${lead.judgment_amount}</li>
                      <li><strong>Lead Score:</strong> ${lead.lead_score}/100</li>
                      <li><strong>State:</strong> ${lead.state}</li>
                      <li><strong>Client Type:</strong> ${lead.client_type}</li>
                    </ul>
                    <p><strong>Action Required:</strong> Please contact this lead within 24 hours and assign to a case manager.</p>
                    <p>View full lead details in the admin portal.</p>
                  `,
                  recipient_email: staffProfile.email,
                  channel: 'email',
                  metadata: {
                    lead_id: lead.id,
                    lead_score: lead.lead_score,
                    judgment_amount: lead.judgment_amount,
                  },
                },
              });
              notificationsSent++;
            }
          }
        }
        break;
      }

      case 'case_resubmitted': {
        if (!request.case_id) throw new Error('case_id required for case_resubmitted event');

        // Fetch case details with organization info
        const { data: caseData } = await supabaseAdmin
          .from('cases')
          .select(`
            *,
            organizations!inner(name, contact_email)
          `)
          .eq('id', request.case_id)
          .single();

        if (caseData) {
          // Notify all admin/staff users about the re-review request
          const { data: staffUsers } = await supabaseAdmin
            .from('user_roles')
            .select('user_id, profiles!inner(email, full_name)')
            .in('role', ['admin', 'staff']);

          for (const staff of staffUsers || []) {
            const staffProfile = staff.profiles as any;
            if (staffProfile?.email) {
              await supabaseAdmin.functions.invoke('send-notification', {
                body: {
                  user_id: staff.user_id,
                  event_type: 'case_resubmitted',
                  subject: `📋 Re-Review Requested: ${caseData.case_number}`,
                  body: `
                    <h2>Case Re-Review Request</h2>
                    <p>Hi ${staffProfile.full_name || 'Team'},</p>
                    <p>A client has submitted new information and is requesting a re-review of a previously rejected case:</p>
                    <ul>
                      <li><strong>Case Number:</strong> ${caseData.case_number}</li>
                      <li><strong>Debtor:</strong> ${caseData.debtor_name}</li>
                      <li><strong>Client:</strong> ${(caseData.organizations as any)?.name || 'Unknown'}</li>
                      <li><strong>Judgment Amount:</strong> $${Number(caseData.original_judgment_amount).toLocaleString()}</li>
                      <li><strong>Original Rejection:</strong> ${caseData.rejection_category || 'Not specified'}</li>
                    </ul>
                    ${request.metadata?.new_info_summary ? `<p><strong>New Information Summary:</strong> ${request.metadata.new_info_summary}</p>` : ''}
                    <p><strong>Action Required:</strong> Please review the new information in the Archive Center → Rejected tab.</p>
                  `,
                  recipient_email: staffProfile.email,
                  channel: 'email',
                  metadata: {
                    case_id: caseData.id,
                    case_number: caseData.case_number,
                    rejection_category: caseData.rejection_category,
                  },
                },
              });
              notificationsSent++;
            }
          }
        }
        break;
      }

      default:
        throw new Error(`Unknown event type: ${request.event_type}`);
    }

    console.log(`Triggered ${notificationsSent} notifications for ${request.event_type}`);

    return new Response(
      JSON.stringify({
        success: true,
        event_type: request.event_type,
        notifications_sent: notificationsSent,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error triggering notifications:', error);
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
