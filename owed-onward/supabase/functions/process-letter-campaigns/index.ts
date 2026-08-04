import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface LetterSequence {
  id: string;
  name: string;
  trigger_type: string;
  trigger_value: string;
  sequence_order: number;
  template_id: string;
  days_after_trigger: number;
  auto_approve: boolean;
  stop_on_payment: boolean;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log("Starting letter campaign processing...");

    // Fetch all active letter sequences
    const { data: sequences, error: seqError } = await supabase
      .from("letter_sequences")
      .select("*")
      .eq("is_active", true)
      .order("sequence_order");

    if (seqError) {
      console.error("Error fetching sequences:", seqError);
      throw seqError;
    }

    console.log(`Found ${sequences?.length || 0} active sequences`);

    let campaignsCreated = 0;
    let campaignsSkipped = 0;

    // Process each sequence
    for (const sequence of sequences || []) {
      const result = await processSequence(supabase, sequence);
      campaignsCreated += result.created;
      campaignsSkipped += result.skipped;
    }

    const response = {
      success: true,
      sequences_processed: sequences?.length || 0,
      campaigns_created: campaignsCreated,
      campaigns_skipped: campaignsSkipped,
      processed_at: new Date().toISOString(),
    };

    console.log("Campaign processing complete:", response);

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Error in process-letter-campaigns:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function processSequence(supabase: any, sequence: LetterSequence) {
  let created = 0;
  let skipped = 0;

  console.log(`Processing sequence: ${sequence.name} (${sequence.trigger_type})`);

  // Get eligible cases based on trigger type
  const eligibleCases = await getEligibleCases(supabase, sequence);

  console.log(`Found ${eligibleCases.length} eligible cases for sequence: ${sequence.name}`);

  for (const caseData of eligibleCases) {
    // Check if campaign already exists for this case and sequence
    const { data: existingCampaign } = await supabase
      .from("letter_campaigns")
      .select("id")
      .eq("case_id", caseData.id)
      .eq("template_id", sequence.template_id)
      .eq("sequence_position", sequence.sequence_order)
      .single();

    if (existingCampaign) {
      skipped++;
      continue;
    }

    // Check if sequence should stop due to payment
    if (sequence.stop_on_payment) {
      const { data: recentPayment } = await supabase
        .from("payments")
        .select("id")
        .eq("case_id", caseData.id)
        .eq("payment_status", "completed")
        .gte("payment_date", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .single();

      if (recentPayment) {
        console.log(`Skipping case ${caseData.case_number} - recent payment received`);
        skipped++;
        continue;
      }
    }

    // Calculate scheduled date
    const scheduledDate = new Date();
    scheduledDate.setDate(scheduledDate.getDate() + sequence.days_after_trigger);

    // Create letter campaign
    const { error: insertError } = await supabase
      .from("letter_campaigns")
      .insert({
        case_id: caseData.id,
        template_id: sequence.template_id,
        sequence_position: sequence.sequence_order,
        trigger_condition: `${sequence.trigger_type}:${sequence.trigger_value}`,
        status: sequence.auto_approve ? "approved" : "pending",
        scheduled_date: scheduledDate.toISOString().split('T')[0],
        metadata: {
          sequence_id: sequence.id,
          sequence_name: sequence.name,
          auto_approved: sequence.auto_approve,
          trigger_evaluated_at: new Date().toISOString(),
        },
      });

    if (insertError) {
      console.error(`Error creating campaign for case ${caseData.case_number}:`, insertError);
      skipped++;
    } else {
      console.log(`Created campaign for case ${caseData.case_number} - ${sequence.name}`);
      created++;
    }
  }

  return { created, skipped };
}

async function getEligibleCases(supabase: any, sequence: LetterSequence) {
  const today = new Date();
  const cases: any[] = [];

  switch (sequence.trigger_type) {
    case "case_status":
      // Cases with specific status
      const { data: statusCases } = await supabase
        .from("cases")
        .select("*")
        .eq("status", sequence.trigger_value);
      
      if (statusCases) cases.push(...statusCases);
      break;

    case "days_overdue":
      // Cases where judgment date + days = overdue threshold
      const daysOverdue = parseInt(sequence.trigger_value);
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOverdue);

      const { data: overdueCases } = await supabase
        .from("cases")
        .select("*")
        .eq("status", "active")
        .lte("judgment_date", cutoffDate.toISOString().split('T')[0]);

      if (overdueCases) {
        // Filter cases that haven't had payment in the overdue period
        for (const caseData of overdueCases) {
          const { data: recentPayments } = await supabase
            .from("payments")
            .select("id")
            .eq("case_id", caseData.id)
            .eq("payment_status", "completed")
            .gte("payment_date", cutoffDate.toISOString());

          if (!recentPayments || recentPayments.length === 0) {
            cases.push(caseData);
          }
        }
      }
      break;

    case "payment_missed":
      // Cases with active payment plans that have missed payments
      const { data: missedPlanCases } = await supabase
        .from("payment_plans")
        .select(`
          case_id,
          cases(*)
        `)
        .eq("is_active", true);

      if (missedPlanCases) {
        for (const plan of missedPlanCases) {
          // Check if last scheduled payment was missed (simplified logic)
          const lastScheduled = new Date();
          lastScheduled.setDate(lastScheduled.getDate() - 30); // Check last 30 days

          const { data: recentPayment } = await supabase
            .from("payments")
            .select("id")
            .eq("case_id", plan.case_id)
            .gte("payment_date", lastScheduled.toISOString())
            .eq("payment_status", "completed")
            .single();

          if (!recentPayment && plan.cases) {
            cases.push(plan.cases);
          }
        }
      }
      break;

    case "enforcement_started":
      // Cases with recently initiated enforcement actions
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const { data: enforcementCases } = await supabase
        .from("enforcement_actions")
        .select(`
          case_id,
          cases(*)
        `)
        .eq("status", "pending")
        .gte("created_at", sevenDaysAgo.toISOString());

      if (enforcementCases) {
        const uniqueCases = new Map();
        enforcementCases.forEach((item: any) => {
          if (item.cases && !uniqueCases.has(item.case_id)) {
            uniqueCases.set(item.case_id, item.cases);
          }
        });
        cases.push(...Array.from(uniqueCases.values()));
      }
      break;

    default:
      console.log(`Unknown trigger type: ${sequence.trigger_type}`);
  }

  return cases;
}
