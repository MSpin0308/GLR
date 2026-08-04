import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log("Starting held payment release process...");

    // 1. Find all payments that are on hold and past their hold date
    const today = new Date().toISOString().split('T')[0];
    
    const { data: heldPayments, error: fetchError } = await supabase
      .from("payments")
      .select(`
        id,
        case_id,
        gross_cents,
        fee_cents,
        net_cents,
        hold_until_date,
        payment_date,
        cases(
          id,
          case_number,
          organization_id,
          creditor_id,
          has_bankruptcy_filing
        )
      `)
      .eq("hold_status", "on_hold")
      .lte("hold_until_date", today);

    if (fetchError) {
      console.error("Error fetching held payments:", fetchError);
      throw fetchError;
    }

    console.log(`Found ${heldPayments?.length || 0} payments ready for release`);

    if (!heldPayments || heldPayments.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: "No payments ready for release",
          released_count: 0,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        }
      );
    }

    const results = [];

    // 2. Process each payment
    for (const payment of heldPayments) {
      try {
        const caseData = payment.cases as any;
        
        // Check if case has bankruptcy filed
        if (caseData?.has_bankruptcy_filing) {
          console.log(`Payment ${payment.id} - Case has bankruptcy, moving to review status`);
          
          await supabase
            .from("payments")
            .update({
              hold_status: "bankruptcy_review",
              reversal_reason: "Bankruptcy filed during hold period - requires manual review",
            })
            .eq("id", payment.id);

          // Create alert for staff
          await supabase
            .from("case_activities")
            .insert({
              case_id: payment.case_id,
              activity_type: "PaymentHoldReview",
              description: `Payment ${payment.id} held for bankruptcy review`,
              outcome: `Amount: $${(payment.net_cents/100).toFixed(2)} - Bankruptcy filed during 90-day hold period`,
              performed_at: new Date().toISOString(),
            });

          results.push({
            payment_id: payment.id,
            case_number: caseData?.case_number,
            status: "bankruptcy_review",
            message: "Moved to bankruptcy review",
          });

          continue;
        }

        // 3. Fetch case details and cost breakdown
        const { data: caseDetails, error: caseError } = await supabase
          .from("cases")
          .select("commission_rate_snapshot, original_judgment_amount")
          .eq("id", payment.case_id)
          .single();

        if (caseError) {
          console.error(`Error fetching case details for ${payment.case_id}:`, caseError);
          throw caseError;
        }

        // Fetch JRS reimbursement costs (court fees - 100% back to JRS)
        const { data: jrsReimbursementCosts, error: jrsError } = await supabase
          .from("case_costs")
          .select("amount")
          .eq("case_id", payment.case_id)
          .eq("cost_recovery_type", "jrs_reimbursement");

        if (jrsError) {
          console.error(`Error fetching JRS reimbursement costs:`, jrsError);
          throw jrsError;
        }

        const courtFeeReimbursementCents = Math.round(
          (jrsReimbursementCosts || []).reduce((sum, cost) => sum + cost.amount, 0) * 100
        );

        // Fetch client-billable costs (research fees - billed to client at 1.5x markup)
        const { data: clientBillableCosts, error: clientCostError } = await supabase
          .from("case_costs")
          .select("amount")
          .eq("case_id", payment.case_id)
          .eq("cost_recovery_type", "client_billable");

        if (clientCostError) {
          console.error(`Error fetching client billable costs:`, clientCostError);
          throw clientCostError;
        }

        const researchCostsCents = Math.round(
          (clientBillableCosts || []).reduce((sum, cost) => sum + cost.amount, 0) * 100
        );
        const researchFeeBilledCents = Math.round(researchCostsCents * 1.5); // 1.5x markup

        console.log(`Case ${payment.case_id}: Court fees: $${courtFeeReimbursementCents/100}, Research costs: $${researchCostsCents/100}, Research fee (1.5x): $${researchFeeBilledCents/100}`);

        // Calculate net cents (gross - processing fees from process-payment)
        const netCents = payment.net_cents || (payment.gross_cents - (payment.fee_cents || 0));

        // 4. Release payment - update status
        const { error: updateError } = await supabase
          .from("payments")
          .update({
            hold_status: "released",
            released_at: new Date().toISOString(),
          })
          .eq("id", payment.id);

        if (updateError) {
          console.error(`Error releasing payment ${payment.id}:`, updateError);
          throw updateError;
        }

        console.log(`Payment ${payment.id} released successfully`);

        // 4. Three-way split calculation
        // Step 1: JRS gets 100% court fee reimbursement (excluded from commission base)
        const courtFeeReimbursement = courtFeeReimbursementCents;
        
        // Step 2: Calculate commission on judgment amount only (subtract court fees from total collected)
        // Net amount collected includes both judgment + court fees, so subtract court fees first
        const judgmentAmountForSplitCents = netCents - courtFeeReimbursement;
        const commissionRate = caseDetails?.commission_rate_snapshot || 0.35;
        const jrsCommissionCents = Math.round(judgmentAmountForSplitCents * commissionRate);
        const clientCommissionCents = judgmentAmountForSplitCents - jrsCommissionCents;
        
        // Step 3: JRS gets research fee billing (billed to client at 1.5x markup)
        const researchFeeBilling = researchFeeBilledCents;
        
        // Final distribution
        const jrsShareCents = courtFeeReimbursement + jrsCommissionCents + researchFeeBilling;
        const clientShareCents = clientCommissionCents - researchFeeBilling;

        console.log(`Three-way split breakdown:`);
        console.log(`  Court Fee Reimbursement (100% JRS): $${courtFeeReimbursement/100}`);
        console.log(`  Commission on $${judgmentAmountForSplitCents/100}: JRS $${jrsCommissionCents/100} (${commissionRate*100}%), Client $${clientCommissionCents/100}`);
        console.log(`  Research Fee Billing (to client): $${researchFeeBilling/100}`);
        console.log(`  FINAL: JRS Total: $${jrsShareCents/100}, Client Net: $${clientShareCents/100}`);

        const { data: commissionData, error: commissionError } = await supabase.functions.invoke(
          "calculate-commission",
          { body: { case_id: payment.case_id } }
        );

        if (commissionError) {
          console.error(`Error calculating commission for case ${payment.case_id}:`, commissionError);
        } else {
          console.log(`Commission calculated for case ${payment.case_id}:`, commissionData);
        }

        // 6. Create notification for creditor
        if (caseData?.creditor_id) {
          await supabase
            .from("notifications")
            .insert({
              user_id: caseData.creditor_id,
              title: "Payment Released",
              message: `Payment of $${(payment.net_cents/100).toFixed(2)} has completed its 90-day hold period and is now available for distribution.`,
              type: "payment_released",
              related_entity_type: "payment",
              related_entity_id: payment.id,
            });
        }

        // 7. Create activity log
        await supabase
          .from("case_activities")
          .insert({
            case_id: payment.case_id,
            activity_type: "PaymentReleased",
            description: `Payment ${payment.id} released after 90-day hold`,
            outcome: `Court Fees Reimbursed: $${(courtFeeReimbursement/100).toFixed(2)}, Commission Split: JRS $${(jrsCommissionCents/100).toFixed(2)} (${(commissionRate*100).toFixed(0)}%), Client $${(clientCommissionCents/100).toFixed(2)}, Research Fee Billed: $${(researchFeeBilling/100).toFixed(2)}, Client Net: $${(clientShareCents/100).toFixed(2)}`,
            performed_at: new Date().toISOString(),
          });

        results.push({
          payment_id: payment.id,
          case_number: caseData?.case_number,
          net_amount: netCents / 100,
          court_fee_reimbursement: courtFeeReimbursement / 100,
          research_fee_billed: researchFeeBilling / 100,
          client_share: clientShareCents / 100,
          jrs_share: jrsShareCents / 100,
          status: "released",
          message: "Successfully released",
        });

      } catch (error: any) {
        console.error(`Error processing payment ${payment.id}:`, error);
        const caseData = payment.cases as any;
        results.push({
          payment_id: payment.id,
          case_number: caseData?.case_number,
          status: "error",
          message: error.message,
        });
      }
    }

    const successCount = results.filter(r => r.status === "released").length;
    const reviewCount = results.filter(r => r.status === "bankruptcy_review").length;
    const errorCount = results.filter(r => r.status === "error").length;

    console.log(`Release process complete: ${successCount} released, ${reviewCount} for review, ${errorCount} errors`);

    return new Response(
      JSON.stringify({
        success: true,
        message: "Held payments release process completed",
        released_count: successCount,
        review_count: reviewCount,
        error_count: errorCount,
        results,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error: any) {
    console.error("Error in release-held-payments:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || "Failed to release held payments",
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
