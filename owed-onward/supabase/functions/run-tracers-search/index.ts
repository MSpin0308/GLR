import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface TracersConfig {
  enabled: boolean;
  baseUrl: string;
  clientId: string;
  apiKey: string;
  environment: 'sandbox' | 'production';
}

interface SearchRequest {
  caseId: string;
  debtorMasterId?: string;
  candidateId?: string;
  searchType: 'FULL_PROFILE' | 'EMPLOYMENT_ONLY' | 'ADDRESS_ONLY' | 'PHONE_ONLY' | 'ASSET_SEARCH';
  // Debtor info
  firstName: string;
  lastName: string;
  middleName?: string;
  ssn?: string;
  ssnLast4?: string;
  dob?: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  phone?: string;
  email?: string;
}

function getTracersConfig(): TracersConfig {
  return {
    enabled: Deno.env.get('TRACERS_ENABLED') === 'true',
    baseUrl: Deno.env.get('TRACERS_BASE_URL') || 'https://api.tracers.com',
    clientId: Deno.env.get('TRACERS_CLIENT_ID') || '',
    apiKey: Deno.env.get('TRACERS_API_KEY') || '',
    environment: (Deno.env.get('TRACERS_ENVIRONMENT') as 'sandbox' | 'production') || 'production',
  };
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  try {
    const searchRequest: SearchRequest = await req.json();
    console.log('Tracers search request received:', { 
      caseId: searchRequest.caseId, 
      searchType: searchRequest.searchType,
      name: `${searchRequest.firstName} ${searchRequest.lastName}`
    });

    // 1. Check configuration
    const config = getTracersConfig();
    
    if (!config.enabled) {
      console.log('Tracers API is not enabled');
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Tracers API is not enabled. Please configure in API Settings.',
          code: 'NOT_ENABLED'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    if (!config.clientId || !config.apiKey) {
      console.log('Tracers credentials not configured');
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Tracers API credentials not configured. Please add Client ID and API Key in API Settings.',
          code: 'NO_CREDENTIALS'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    // 2. Create trace_runs record (PENDING)
    const { data: traceRun, error: traceRunError } = await supabase
      .from('trace_runs')
      .insert({
        case_id: searchRequest.caseId,
        candidate_id: searchRequest.candidateId || null,
        debtor_master_id: searchRequest.debtorMasterId || null,
        provider: 'TRACERS',
        search_type: searchRequest.searchType,
        status: 'PENDING',
        cost_cents: 0,
        search_params: {
          firstName: searchRequest.firstName,
          lastName: searchRequest.lastName,
          middleName: searchRequest.middleName,
          state: searchRequest.state,
          city: searchRequest.city,
          searchType: searchRequest.searchType
        },
        leads_created_count: 0,
      })
      .select('id')
      .single();

    if (traceRunError) {
      console.error('Failed to create trace_runs record:', traceRunError);
      throw new Error('Failed to create trace run record');
    }

    const traceRunId = traceRun.id;
    console.log('Created trace_runs record:', traceRunId);

    // 3. Build API request payload (per ChatGPT specification)
    const apiPayload = buildTracersRequestPayload(searchRequest);
    console.log('Built API payload:', JSON.stringify(apiPayload));

    // 4. Check if we're in sandbox/test mode
    if (config.environment === 'sandbox') {
      console.log('Running in SANDBOX mode - returning mock data');
      
      // Return mock response for testing
      const mockResponse = generateMockTracersResponse(searchRequest);
      
      // Update trace_runs with mock data
      await supabase
        .from('trace_runs')
        .update({
          status: 'SUCCESS',
          completed_at: new Date().toISOString(),
          cost_cents: 150, // Mock cost $1.50
          raw_payload: mockResponse,
          leads_created_count: countMockLeads(mockResponse),
        })
        .eq('id', traceRunId);

      // Insert mock leads
      const leadsCreated = await insertMockLeads(supabase, searchRequest.caseId, searchRequest.candidateId, traceRunId, mockResponse);

      // Log activity
      await supabase.from('case_activities').insert({
        case_id: searchRequest.caseId,
        activity_type: 'SkipTraceCompleted',
        description: `TRACERS ${searchRequest.searchType} search completed (SANDBOX) - ${leadsCreated} leads found`,
        internal_only: true,
      });

      return new Response(
        JSON.stringify({
          success: true,
          traceRunId,
          leadsCreated,
          costCents: 150,
          mode: 'sandbox',
          message: 'Sandbox mode - mock data returned'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 5. Call actual Tracers API (PRODUCTION)
    console.log('Calling Tracers API at:', `${config.baseUrl}/v1/search/skip-trace`);
    
    try {
      const tracersResponse = await fetch(`${config.baseUrl}/v1/search/skip-trace`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.apiKey}`,
          'X-Client-ID': config.clientId,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(apiPayload),
      });

      if (!tracersResponse.ok) {
        const errorText = await tracersResponse.text();
        console.error('Tracers API error:', tracersResponse.status, errorText);
        
        // Update trace_runs as FAILED
        await supabase
          .from('trace_runs')
          .update({
            status: 'FAILED',
            completed_at: new Date().toISOString(),
            error_message: `API Error ${tracersResponse.status}: ${errorText}`,
          })
          .eq('id', traceRunId);

        // Handle specific error codes
        if (tracersResponse.status === 401) {
          return new Response(
            JSON.stringify({ 
              success: false, 
              error: 'Tracers authentication failed. Check your API credentials.',
              code: 'AUTH_FAILED',
              traceRunId
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
          );
        } else if (tracersResponse.status === 429) {
          return new Response(
            JSON.stringify({ 
              success: false, 
              error: 'Rate limit exceeded. Please try again later.',
              code: 'RATE_LIMITED',
              traceRunId
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 429 }
          );
        }

        return new Response(
          JSON.stringify({ 
            success: false, 
            error: `Tracers API error: ${tracersResponse.status}`,
            details: errorText,
            traceRunId
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
        );
      }

      const tracersData = await tracersResponse.json();
      console.log('Tracers API response received, report_id:', tracersData.report_id);

      // 6. Update trace_runs with raw response
      const costCents = tracersData.cost_cents || 0;
      
      await supabase
        .from('trace_runs')
        .update({
          status: tracersData.status === 'SUCCESS' ? 'SUCCESS' : 
                  tracersData.status === 'PARTIAL' ? 'PARTIAL' : 'FAILED',
          completed_at: new Date().toISOString(),
          cost_cents: costCents,
          raw_payload: tracersData,
        })
        .eq('id', traceRunId);

      // 7. Map and insert leads
      const leadsCreated = await mapAndInsertLeads(supabase, searchRequest.caseId, searchRequest.candidateId, traceRunId, tracersData);

      // 8. Update leads count
      await supabase
        .from('trace_runs')
        .update({ leads_created_count: leadsCreated })
        .eq('id', traceRunId);

      // 9. Log activity
      await supabase.from('case_activities').insert({
        case_id: searchRequest.caseId,
        activity_type: 'SkipTraceCompleted',
        description: `TRACERS ${searchRequest.searchType} search completed - ${leadsCreated} leads found, cost: $${(costCents / 100).toFixed(2)}`,
        internal_only: true,
      });

      // 10. Return success
      return new Response(
        JSON.stringify({
          success: true,
          traceRunId,
          leadsCreated,
          costCents,
          reportId: tracersData.report_id,
          status: tracersData.status,
          mode: 'production'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );

    } catch (fetchError: unknown) {
      console.error('Fetch error calling Tracers:', fetchError);
      
      const errorMessage = fetchError instanceof Error ? fetchError.message : String(fetchError);
      
      // Update trace_runs as FAILED
      await supabase
        .from('trace_runs')
        .update({
          status: 'FAILED',
          completed_at: new Date().toISOString(),
          error_message: `Network error: ${errorMessage}`,
        })
        .eq('id', traceRunId);

      throw fetchError;
    }

  } catch (error: unknown) {
    console.error('Error in run-tracers-search:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: errorMessage
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});

// ============================================
// HELPER FUNCTIONS
// ============================================

function buildTracersRequestPayload(req: SearchRequest) {
  // Build payload per ChatGPT specification
  const payload: any = {
    subject: {
      firstName: req.firstName,
      lastName: req.lastName,
    },
    options: {
      includePhones: true,
      includeEmails: true,
      includeAddresses: true,
      includeEmployers: true,
      includeProperties: true,
      includeVehicles: true,
      includeCivilCases: true,
      includeCriminalCases: true,
      includeBankruptcies: true,
      includeDeathRecords: true,
      includeUtilities: true,
      includeLicenses: true,
      includeRelatives: true,
      includeBusinessInterests: true,
    }
  };

  // Add optional fields
  if (req.middleName) payload.subject.middleName = req.middleName;
  if (req.ssn) payload.subject.ssn = req.ssn;
  else if (req.ssnLast4) payload.subject.ssnLast4 = req.ssnLast4;
  if (req.dob) payload.subject.dob = req.dob;
  if (req.phone) payload.subject.phone = req.phone;
  if (req.email) payload.subject.email = req.email;

  // Add address if provided
  if (req.address || req.city || req.state || req.zip) {
    payload.subject.address = {};
    if (req.address) payload.subject.address.street = req.address;
    if (req.city) payload.subject.address.city = req.city;
    if (req.state) payload.subject.address.state = req.state;
    if (req.zip) payload.subject.address.zip = req.zip;
  }

  // Adjust options based on search type
  if (req.searchType === 'EMPLOYMENT_ONLY') {
    payload.options = { includeEmployers: true };
  } else if (req.searchType === 'ADDRESS_ONLY') {
    payload.options = { includeAddresses: true };
  } else if (req.searchType === 'PHONE_ONLY') {
    payload.options = { includePhones: true, includeEmails: true };
  } else if (req.searchType === 'ASSET_SEARCH') {
    payload.options = { includeProperties: true, includeVehicles: true, includeBusinessInterests: true };
  }

  return payload;
}

function generateMockTracersResponse(req: SearchRequest) {
  // Generate mock data for sandbox testing
  return {
    report_id: `MOCK-${Date.now()}`,
    status: 'SUCCESS',
    cost_cents: 150,
    person: {
      first_name: req.firstName,
      last_name: req.lastName,
      middle_name: req.middleName,
    },
    addresses: [
      {
        address1: '123 Mock Street',
        city: req.city || 'Test City',
        state: req.state || 'MI',
        zip: req.zip || '48104',
        is_current: true,
        first_seen: '2022-01-01',
        last_seen: '2024-12-01',
        type: 'RESIDENTIAL',
      },
      {
        address1: '456 Previous Ave',
        city: 'Old Town',
        state: req.state || 'MI',
        zip: '48105',
        is_current: false,
        first_seen: '2019-06-01',
        last_seen: '2021-12-31',
        type: 'RESIDENTIAL',
      }
    ],
    phones: [
      {
        phone: '5551234567',
        type: 'MOBILE',
        carrier: 'Verizon',
        is_connected: true,
        is_current: true,
        last_seen: '2024-11-01',
      },
      {
        phone: '5559876543',
        type: 'LANDLINE',
        is_connected: false,
        is_current: false,
        last_seen: '2021-03-15',
      }
    ],
    emails: [
      {
        email: `${req.firstName.toLowerCase()}.${req.lastName.toLowerCase()}@email.com`,
        is_valid: true,
        first_seen: '2020-01-01',
      }
    ],
    employers: [
      {
        employer_name: 'Mock Corporation Inc',
        address: '789 Business Blvd',
        city: 'Commerce City',
        state: req.state || 'MI',
        zip: '48106',
        phone: '5555550100',
        job_title: 'Account Manager',
        is_current: true,
        start_date: '2021-03-15',
      }
    ],
    properties: [],
    vehicles: [
      {
        make: 'Toyota',
        model: 'Camry',
        year: '2020',
        color: 'Silver',
        plate: 'ABC1234',
        plate_state: req.state || 'MI',
      }
    ],
    banking: [
      {
        bank_name: 'Chase Bank',
        relationship: 'LIKELY',
        likelihood: 'MEDIUM',
        is_current: true,
      }
    ],
    civil_records: [],
    criminal_records: [],
    bankruptcies: [],
    marriages: [],
    associates: [
      {
        name: 'Jane Doe',
        relationship: 'SPOUSE',
        is_current: true,
      }
    ],
    licenses: [],
    businesses: [],
    death_record: null,
  };
}

function countMockLeads(response: any): number {
  let count = 0;
  if (response.addresses) count += response.addresses.length;
  if (response.phones) count += response.phones.length;
  if (response.emails) count += response.emails.length;
  if (response.employers) count += response.employers.length;
  if (response.properties) count += response.properties.length;
  if (response.vehicles) count += response.vehicles.length;
  if (response.banking) count += response.banking.length;
  if (response.civil_records) count += response.civil_records.length;
  if (response.criminal_records) count += response.criminal_records.length;
  if (response.bankruptcies) count += response.bankruptcies.length;
  if (response.marriages) count += response.marriages.length;
  if (response.associates) count += response.associates.length;
  if (response.licenses) count += response.licenses.length;
  if (response.businesses) count += response.businesses.length;
  if (response.death_record) count += 1;
  return count;
}

async function insertMockLeads(supabase: any, caseId: string, candidateId: string | undefined, traceRunId: string, response: any): Promise<number> {
  const leads: any[] = [];

  // Map addresses
  if (response.addresses) {
    for (const addr of response.addresses) {
      leads.push({
        case_id: caseId,
        candidate_id: candidateId,
        trace_run_id: traceRunId,
        lead_type: 'address',
        source: 'TRACERS',
        confidence_score: addr.is_current ? 0.85 : 0.65,
        status: 'pending',
        first_seen: addr.first_seen,
        last_seen: addr.last_seen,
        data: {
          address_line1: addr.address1,
          city: addr.city,
          state: addr.state,
          zip_code: addr.zip,
          address_type: addr.type || 'RESIDENTIAL',
          is_current: addr.is_current,
        },
      });
    }
  }

  // Map phones
  if (response.phones) {
    for (const phone of response.phones) {
      leads.push({
        case_id: caseId,
        candidate_id: candidateId,
        trace_run_id: traceRunId,
        lead_type: 'phone',
        source: 'TRACERS',
        confidence_score: phone.is_connected ? 0.85 : 0.55,
        status: 'pending',
        last_seen: phone.last_seen,
        data: {
          phone_number: phone.phone,
          phone_type: phone.type || 'UNKNOWN',
          carrier: phone.carrier,
          is_connected: phone.is_connected,
          is_current: phone.is_current,
        },
      });
    }
  }

  // Map emails
  if (response.emails) {
    for (const email of response.emails) {
      leads.push({
        case_id: caseId,
        candidate_id: candidateId,
        trace_run_id: traceRunId,
        lead_type: 'email',
        source: 'TRACERS',
        confidence_score: 0.80,
        status: 'pending',
        first_seen: email.first_seen,
        data: {
          email_address: email.email,
          is_valid: email.is_valid,
          is_current: true,
        },
      });
    }
  }

  // Map employers
  if (response.employers) {
    for (const emp of response.employers) {
      leads.push({
        case_id: caseId,
        candidate_id: candidateId,
        trace_run_id: traceRunId,
        lead_type: 'employment',
        source: 'TRACERS',
        confidence_score: emp.is_current ? 0.90 : 0.70,
        status: 'pending',
        first_seen: emp.start_date,
        data: {
          employer_name: emp.employer_name,
          employer_address: emp.address,
          employer_city: emp.city,
          employer_state: emp.state,
          employer_zip: emp.zip,
          employer_phone: emp.phone,
          job_title: emp.job_title,
          is_current: emp.is_current,
        },
      });
    }
  }

  // Map vehicles
  if (response.vehicles) {
    for (const veh of response.vehicles) {
      leads.push({
        case_id: caseId,
        candidate_id: candidateId,
        trace_run_id: traceRunId,
        lead_type: 'vehicle',
        source: 'TRACERS',
        confidence_score: 0.85,
        status: 'pending',
        data: {
          vin: veh.vin,
          make: veh.make,
          model: veh.model,
          year: veh.year,
          color: veh.color,
          license_plate: veh.plate,
          license_state: veh.plate_state,
        },
      });
    }
  }

  // Map banking
  if (response.banking) {
    for (const bank of response.banking) {
      leads.push({
        case_id: caseId,
        candidate_id: candidateId,
        trace_run_id: traceRunId,
        lead_type: 'bank',
        source: 'TRACERS',
        confidence_score: bank.likelihood === 'HIGH' ? 0.85 : bank.likelihood === 'MEDIUM' ? 0.65 : 0.45,
        status: 'pending',
        data: {
          bank_name: bank.bank_name,
          relationship: bank.relationship,
          likelihood: bank.likelihood,
          is_current: bank.is_current,
        },
      });
    }
  }

  // Map associates
  if (response.associates) {
    for (const assoc of response.associates) {
      leads.push({
        case_id: caseId,
        candidate_id: candidateId,
        trace_run_id: traceRunId,
        lead_type: 'relationship',
        source: 'TRACERS',
        confidence_score: 0.75,
        status: 'pending',
        data: {
          associate_name: assoc.name,
          relationship: assoc.relationship,
          is_current: assoc.is_current,
        },
      });
    }
  }

  // Insert all leads
  if (leads.length > 0) {
    const { error } = await supabase
      .from('debtor_intelligence_leads')
      .insert(leads);
    
    if (error) {
      console.error('Error inserting mock leads:', error);
      return 0;
    }
  }

  return leads.length;
}

async function mapAndInsertLeads(supabase: any, caseId: string, candidateId: string | undefined, traceRunId: string, response: any): Promise<number> {
  // This uses the same logic as insertMockLeads but for real API responses
  // The structure should be the same since we built the mock to match the expected API format
  return insertMockLeads(supabase, caseId, candidateId, traceRunId, response);
}
