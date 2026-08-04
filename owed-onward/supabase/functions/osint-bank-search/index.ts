import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { case_id, user_id } = await req.json();

    if (!case_id) {
      throw new Error('case_id is required');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log(`Starting bank search for case: ${case_id}`);

    // Get case data
    const { data: caseData, error: caseError } = await supabase
      .from('cases')
      .select('*')
      .eq('id', case_id)
      .single();

    if (caseError || !caseData) {
      throw new Error('Case not found');
    }

    const debtorName = caseData.debtor_name;
    const debtorCity = caseData.debtor_city;
    const debtorState = caseData.judgment_state || caseData.debtor_state;
    
    // Extract Ultimate Questionnaire financial fields
    const knownBank = caseData.known_bank_name;
    const directDepositBank = caseData.direct_deposit_bank;
    const bouncedCheckBank = caseData.bounced_check_bank;
    const paymentAppUsernames = caseData.payment_app_usernames;
    
    console.log(`Enhanced financial data: Known Bank: ${knownBank}, Direct Deposit: ${directDepositBank}, Bounced Check: ${bouncedCheckBank}`);
    
    let leadsFound = 0;
    
    // If client provided specific bank info, create leads from those first
    const clientBanks = [
      { name: knownBank, source_type: 'known_bank' },
      { name: directDepositBank, source_type: 'direct_deposit' },
      { name: bouncedCheckBank, source_type: 'bounced_check' },
    ].filter(b => b.name);
    
    for (const bank of clientBanks) {
      const { data: existingClientLead } = await supabase
        .from('debtor_intelligence_leads')
        .select('id')
        .eq('case_id', case_id)
        .eq('lead_type', 'bank')
        .eq('source', 'client_questionnaire')
        .ilike('data->>bank_name', bank.name)
        .maybeSingle();
      
      if (!existingClientLead) {
        await supabase.from('debtor_intelligence_leads').insert({
          case_id,
          lead_type: 'bank',
          source: 'client_questionnaire',
          confidence_score: bank.source_type === 'bounced_check' ? 0.95 : 0.85,
          status: 'pending',
          data: {
            bank_name: bank.name,
            source_type: bank.source_type,
            source_note: `Provided by client in case submission (${bank.source_type.replace('_', ' ')})`
          }
        });
        leadsFound++;
        console.log(`Created bank lead from client questionnaire: ${bank.name}`);
      }
    }
    
    // Create payment app leads if provided
    if (paymentAppUsernames) {
      const { data: existingPaymentLead } = await supabase
        .from('debtor_intelligence_leads')
        .select('id')
        .eq('case_id', case_id)
        .eq('lead_type', 'bank')
        .eq('source', 'client_questionnaire')
        .ilike('data->>account_type', 'payment_app')
        .maybeSingle();
      
      if (!existingPaymentLead) {
        await supabase.from('debtor_intelligence_leads').insert({
          case_id,
          lead_type: 'bank',
          source: 'client_questionnaire',
          confidence_score: 0.7,
          status: 'pending',
          data: {
            account_type: 'payment_app',
            usernames: paymentAppUsernames,
            source_note: 'Payment app usernames provided by client'
          }
        });
        leadsFound++;
        console.log(`Created payment app lead from client questionnaire`);
      }
    }

    // Search existing employment leads for payroll/bank mentions
    const { data: employmentLeads } = await supabase
      .from('debtor_intelligence_leads')
      .select('*')
      .eq('case_id', case_id)
      .eq('lead_type', 'employment');

    if (employmentLeads) {
      for (const lead of employmentLeads) {
        const data = lead.data as any;
        // Check if employer data mentions direct deposit or bank
        if (data?.employer_name) {
          // Look for bank clues in existing data
          const bankKeywords = ['direct deposit', 'payroll', 'bank', 'credit union'];
          const hasBank = bankKeywords.some(kw => 
            JSON.stringify(data).toLowerCase().includes(kw.toLowerCase())
          );
          
          if (hasBank && data.payroll_processor) {
            const { data: existing } = await supabase
              .from('debtor_intelligence_leads')
              .select('id')
              .eq('case_id', case_id)
              .eq('lead_type', 'bank')
              .contains('data', { inferred_from: lead.id })
              .maybeSingle();

            if (!existing) {
              await supabase.from('debtor_intelligence_leads').insert({
                case_id,
                lead_type: 'bank',
                source: 'employment_inference',
                confidence_score: 0.4,
                status: 'pending',
                data: {
                  payroll_processor: data.payroll_processor,
                  inferred_from: lead.id,
                  inference_reason: 'Derived from employment record',
                  found_at: new Date().toISOString()
                }
              });
              leadsFound++;
            }
          }
        }
      }
    }

    // Get API keys from api_secrets table
    const { data: secrets } = await supabase
      .from('api_secrets')
      .select('secret_key, secret_value')
      .in('secret_key', ['GOOGLE_PSE_API_KEY', 'GOOGLE_PSE_ENGINE_ID']);

    const googleApiKey = secrets?.find(s => s.secret_key === 'GOOGLE_PSE_API_KEY')?.secret_value;
    const googlePseId = secrets?.find(s => s.secret_key === 'GOOGLE_PSE_ENGINE_ID')?.secret_value;
    
    // NEIGHBORING STATES MAP for expanded searches
    const neighboringStates: Record<string, string[]> = {
      'WI': ['MI', 'MN', 'IL', 'IA'],
      'MI': ['WI', 'IN', 'OH', 'IL'],
      'IN': ['MI', 'IL', 'OH', 'KY'],
      'IL': ['WI', 'IN', 'MO', 'IA'],
      'MN': ['WI', 'ND', 'SD', 'IA'],
    };
    const neighbors = neighboringStates[debtorState] || [];
    
    if (googleApiKey && googlePseId) {
      // PHASE 1: NATIONWIDE queries (no state restriction)
      const nationwideQueries = [
        `"${debtorName}" bank account`,
        `"${debtorName}" credit union`,
        `"${debtorName}" direct deposit`,
      ];
      
      // PHASE 2: NEIGHBORING STATE queries
      const neighboringQueries = neighbors.flatMap(neighborState => [
        `"${debtorName}" bank ${neighborState}`,
        `"${debtorName}" credit union ${neighborState}`,
      ]);
      
      // PHASE 3: Known state queries
      const knownStateQueries = [
        `"${debtorName}" bank ${debtorCity || ''} ${debtorState}`,
        `"${debtorName}" credit union ${debtorState}`,
      ];
      
      // Combine: nationwide first, neighbors, then known state
      const searchQueries = [...nationwideQueries, ...neighboringQueries, ...knownStateQueries];

      for (const query of searchQueries) {
        try {
          const searchUrl = `https://www.googleapis.com/customsearch/v1?key=${googleApiKey}&cx=${googlePseId}&q=${encodeURIComponent(query)}`;
          const response = await fetch(searchUrl);
          
          if (response.ok) {
            const data = await response.json();
            
            if (data.items && data.items.length > 0) {
              for (const item of data.items.slice(0, 2)) {
                const title = item.title || '';
                const snippet = item.snippet || '';
                const link = item.link || '';
                
                // Check for bank-related content
                const bankKeywords = ['bank', 'credit union', 'financial', 'deposit', 'account'];
                const hasBankContent = bankKeywords.some(kw => 
                  title.toLowerCase().includes(kw.toLowerCase()) || 
                  snippet.toLowerCase().includes(kw.toLowerCase())
                );
                
                if (hasBankContent) {
                  const { data: existing } = await supabase
                    .from('debtor_intelligence_leads')
                    .select('id')
                    .eq('case_id', case_id)
                    .eq('lead_type', 'bank')
                    .eq('source_url', link)
                    .maybeSingle();
                  
                  if (!existing) {
                    await supabase.from('debtor_intelligence_leads').insert({
                      case_id,
                      lead_type: 'bank',
                      source: 'google_pse',
                      source_url: link,
                      confidence_score: 0.4,
                      status: 'pending',
                      data: {
                        title,
                        snippet,
                        search_query: query,
                        found_at: new Date().toISOString()
                      }
                    });
                    leadsFound++;
                  }
                }
              }
            }
          }
        } catch (err) {
          console.error('Google PSE bank search error:', err);
        }
      }
    }

    // Log activity
    await supabase.from('case_activities').insert({
      case_id,
      activity_type: 'IntelligenceSearch',
      description: `Bank/Financial OSINT search completed. Found ${leadsFound} potential leads.`,
      performed_by: user_id,
      performed_at: new Date().toISOString()
    });

    console.log(`Bank search complete. Found ${leadsFound} leads.`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        leads_found: leadsFound,
        message: `Found ${leadsFound} bank/financial leads`
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Bank search error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});