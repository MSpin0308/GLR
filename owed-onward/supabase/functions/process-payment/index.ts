import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PaymentRequest {
  case_id: string;
  amount: number;
  fees?: number;
  source: 'debtor_card' | 'ach' | 'employer' | 'court';
  payment_date?: string;
  external_tx_id?: string;
}

interface AllocationResult {
  fees: number;
  nonrecoverable_jrs_costs: number; // NEW - deducted first before commission split
  recoverable_costs: number;
  interest: number;
  principal: number;
  remaining: number;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    const paymentData: PaymentRequest = await req.json();

    console.log('Processing payment:', paymentData);

    const {
      case_id,
      amount,
      fees = 0,
      source,
      payment_date = new Date().toISOString(),
      external_tx_id,
    } = paymentData;

    if (!case_id || !amount || amount <= 0) {
      throw new Error('Invalid payment data');
    }

    // Get current balance by calling calculate-interest
    const balanceResponse = await fetch(
      `${Deno.env.get('SUPABASE_URL')}/functions/v1/calculate-interest/${case_id}?as_of=${new Date().toISOString().split('T')[0]}`,
      {
        headers: {
          Authorization: req.headers.get('Authorization')!,
        },
      }
    );

    if (!balanceResponse.ok) {
      throw new Error('Failed to calculate current balance');
    }

    const currentBalance = await balanceResponse.json();

    console.log('Current balance:', currentBalance);

    // Fetch JRS reimbursement costs (court fees - 100% back to JRS, not in commission split)
    const { data: jrsReimbursementCosts, error: costError } = await supabaseClient
      .from('case_costs')
      .select('amount')
      .eq('case_id', case_id)
      .eq('cost_recovery_type', 'jrs_reimbursement');

    if (costError) {
      console.error('Error fetching JRS reimbursement costs:', costError);
      throw costError;
    }

    const totalJrsReimbursementCosts = jrsReimbursementCosts?.reduce(
      (sum, cost) => sum + Number(cost.amount),
      0
    ) || 0;
    
    // Also fetch client-billable research costs for tracking
    const { data: clientBillableCosts } = await supabaseClient
      .from('case_costs')
      .select('amount')
      .eq('case_id', case_id)
      .eq('cost_recovery_type', 'client_billable');
    
    const totalClientBillableCosts = clientBillableCosts?.reduce(
      (sum, cost) => sum + Number(cost.amount),
      0
    ) || 0;

    // NEW: Three-category waterfall - fees → JRS reimbursement (court fees) → recoverable costs → interest → principal
    // Note: client_billable costs are tracked but not deducted here - they're billed at markup during release
    const allocation: AllocationResult = {
      fees: 0,
      nonrecoverable_jrs_costs: totalJrsReimbursementCosts, // Track court fees for reimbursement
      recoverable_costs: 0,
      interest: 0,
      principal: 0,
      remaining: amount,
    };

    // 1. Deduct processing fees first
    if (fees > 0) {
      allocation.fees = Math.min(fees, allocation.remaining);
      allocation.remaining -= allocation.fees;
    }

    // 2. JRS reimbursement costs (court fees) - tracked but not deducted from remaining
    // These will be reimbursed 100% to JRS during payment release, outside commission split

    // 3. Apply to recoverable costs (these ARE in the commission split)
    if (allocation.remaining > 0 && currentBalance.recoverable_costs > 0) {
      allocation.recoverable_costs = Math.min(currentBalance.recoverable_costs, allocation.remaining);
      allocation.remaining -= allocation.recoverable_costs;
    }

    // 4. Apply to interest
    if (allocation.remaining > 0 && currentBalance.interest > 0) {
      allocation.interest = Math.min(currentBalance.interest, allocation.remaining);
      allocation.remaining -= allocation.interest;
    }

    // 5. Apply to principal
    if (allocation.remaining > 0 && currentBalance.principal > 0) {
      allocation.principal = Math.min(currentBalance.principal, allocation.remaining);
      allocation.remaining -= allocation.principal;
    }

    console.log('Payment allocation (Phase 2):', allocation);

    // Convert to cents for storage
    const gross_cents = Math.round(amount * 100);
    const fee_cents = Math.round(fees * 100);
    const net_cents = gross_cents - fee_cents;

    // 4. PHASE 3: Create payment record with 90-DAY HOLD
    const paymentDateObj = new Date(payment_date);
    const holdUntilDate = new Date(paymentDateObj);
    holdUntilDate.setDate(holdUntilDate.getDate() + 90); // 90-day hold for bankruptcy preference

    const { data: payment, error: paymentError } = await supabaseClient
      .from('payments')
      .insert({
        case_id,
        amount,
        source,
        gross_cents,
        fee_cents,
        net_cents,
        payment_date,
        external_tx_id,
        payment_status: 'completed',
        payment_method: source,
        allocated_to_principal: allocation.principal,
        allocated_to_interest: allocation.interest,
        allocated_to_costs: allocation.recoverable_costs,
        // PHASE 3: 90-day hold fields
        hold_status: 'on_hold',
        hold_until_date: holdUntilDate.toISOString().split('T')[0],
        created_by: (await supabaseClient.auth.getUser()).data.user?.id,
      })
      .select()
      .single();

    if (paymentError || !payment) {
      throw new Error(`Failed to create payment record: ${paymentError?.message}`);
    }

    console.log('Payment record created:', payment.id);

    // 5. Calculate new balances
    const newBalanceCosts = Math.max(0, currentBalance.recoverable_costs - allocation.recoverable_costs);
    const newBalanceInterest = Math.max(0, currentBalance.interest - allocation.interest);
    const newBalancePrincipal = Math.max(0, currentBalance.principal - allocation.principal);
    const newBalanceTotal = newBalanceCosts + newBalanceInterest + newBalancePrincipal;

    // 6. Create ledger entries (multiple entries for transparency)
    const ledgerEntries = [];

    // Fees entry (if any)
    if (allocation.fees > 0) {
      ledgerEntries.push({
        case_id,
        payment_id: payment.id,
        transaction_type: 'payment',
        transaction_date: payment_date,
        description: 'Processing fees deducted',
        total_amount: -allocation.fees,
        cost_amount: 0,
        interest_amount: 0,
        principal_amount: 0,
        balance_costs: currentBalance.recoverable_costs,
        balance_interest: currentBalance.interest,
        balance_principal: currentBalance.principal,
        balance_total: currentBalance.total,
        created_by: payment.created_by,
      });
    }

    // Court fee tracking entry (for reference only - actual reimbursement happens at release)
    if (allocation.nonrecoverable_jrs_costs > 0) {
      ledgerEntries.push({
        case_id,
        payment_id: payment.id,
        transaction_type: 'payment',
        transaction_date: payment_date,
        description: `Court fees pending reimbursement: $${allocation.nonrecoverable_jrs_costs.toFixed(2)} (100% to JRS, not in commission split)`,
        total_amount: 0, // Not deducted from balance - tracked separately
        cost_amount: 0,
        interest_amount: 0,
        principal_amount: 0,
        balance_costs: currentBalance.recoverable_costs,
        balance_interest: currentBalance.interest,
        balance_principal: currentBalance.principal,
        balance_total: currentBalance.total,
        created_by: payment.created_by,
      });
    }

    // Main payment allocation entry (recoverable costs, interest, principal)
    const mainAllocationAmount = allocation.recoverable_costs + allocation.interest + allocation.principal;
    if (mainAllocationAmount > 0) {
      ledgerEntries.push({
        case_id,
        payment_id: payment.id,
        transaction_type: 'payment',
        transaction_date: payment_date,
        description: `Payment received - ${source} (90-day hold until ${holdUntilDate.toISOString().split('T')[0]})`,
        total_amount: -mainAllocationAmount,
        cost_amount: -allocation.recoverable_costs,
        interest_amount: -allocation.interest,
        principal_amount: -allocation.principal,
        balance_costs: newBalanceCosts,
        balance_interest: newBalanceInterest,
        balance_principal: newBalancePrincipal,
        balance_total: newBalanceTotal,
        created_by: payment.created_by,
      });
    }

    // Insert all ledger entries
    const { error: ledgerError } = await supabaseClient
      .from('balance_ledger')
      .insert(ledgerEntries);

    if (ledgerError) {
      console.error('Failed to create ledger entries:', ledgerError);
      throw new Error('Failed to create ledger entries');
    }

    console.log(`Created ${ledgerEntries.length} ledger entries`);

    // 7. Create activity log
    const { error: activityError } = await supabaseClient
      .from('case_activities')
      .insert({
        case_id,
        activity_type: 'PaymentReceived',
        description: `Payment of $${amount.toFixed(2)} received via ${source}`,
        outcome: `Allocated: Fees $${allocation.fees.toFixed(2)}, Recoverable Costs $${allocation.recoverable_costs.toFixed(2)}, Interest $${allocation.interest.toFixed(2)}, Principal $${allocation.principal.toFixed(2)}. Court fees for reimbursement: $${allocation.nonrecoverable_jrs_costs.toFixed(2)}. Client billable costs: $${totalClientBillableCosts.toFixed(2)}. Hold until: ${holdUntilDate.toISOString().split('T')[0]}`,
        performed_at: payment_date,
      });

    if (activityError) {
      console.error('Activity log error:', activityError);
    }

    // NOTE: Commission calculation and payout processing will happen AFTER 90-day hold is released
    // via the release-held-payments edge function (runs daily via cron)

    return new Response(
      JSON.stringify({
        success: true,
        payment_id: payment.id,
        allocation: {
          ...allocation,
          hold_until_date: holdUntilDate.toISOString().split('T')[0],
        },
        previous_balance: currentBalance,
        new_balance: {
          costs: newBalanceCosts,
          interest: newBalanceInterest,
          principal: newBalancePrincipal,
          total: newBalanceTotal,
        },
        message: `Payment processed successfully. Funds on hold until ${holdUntilDate.toISOString().split('T')[0]} (90-day bankruptcy preference period).`,
        ledger_entries_created: ledgerEntries.length,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error processing payment:', error);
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
