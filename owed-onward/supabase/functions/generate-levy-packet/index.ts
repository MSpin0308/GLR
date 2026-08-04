import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface LevyPacketRequest {
  case_id: string;
  enforcement_action_id: string;
  levy_type: "wage_garnishment" | "bank_levy" | "property_execution" | "vehicle_seizure";
  include_notary_placeholder: boolean;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { case_id, enforcement_action_id, levy_type, include_notary_placeholder = true }: LevyPacketRequest = await req.json();

    console.log(`Generating levy packet for case: ${case_id}, type: ${levy_type}`);

    // Fetch case data
    const { data: caseData, error: caseError } = await supabase
      .from("cases")
      .select(`
        *,
        organization:organizations(*)
      `)
      .eq("id", case_id)
      .single();

    if (caseError || !caseData) {
      throw new Error("Case not found");
    }

    // Fetch enforcement action
    const { data: enforcementData, error: enforcementError } = await supabase
      .from("enforcement_actions")
      .select(`
        *,
        asset:debtor_assets(*)
      `)
      .eq("id", enforcement_action_id)
      .single();

    if (enforcementError || !enforcementData) {
      throw new Error("Enforcement action not found");
    }

    // Fetch current balance
    const { data: balanceData } = await supabase
      .from("balance_ledger")
      .select("*")
      .eq("case_id", case_id)
      .order("transaction_date", { ascending: false })
      .limit(1)
      .single();

    const balance = balanceData || {
      balance_principal: 0,
      balance_interest: 0,
      balance_costs: 0,
      balance_total: 0,
    };

    // Generate levy packet based on type
    let documents: any[] = [];
    let packetName = "";

    switch (levy_type) {
      case "wage_garnishment":
        documents = await generateWageGarnishmentPacket(supabase, caseData, enforcementData, balance);
        packetName = "Wage Garnishment Packet";
        break;

      case "bank_levy":
        documents = await generateBankLevyPacket(supabase, caseData, enforcementData, balance);
        packetName = "Bank Levy Packet";
        break;

      case "property_execution":
        documents = await generatePropertyExecutionPacket(supabase, caseData, enforcementData, balance);
        packetName = "Property Execution Packet";
        break;

      case "vehicle_seizure":
        documents = await generateVehicleSeizurePacket(supabase, caseData, enforcementData, balance);
        packetName = "Vehicle Seizure Packet";
        break;

      default:
        throw new Error(`Unsupported levy type: ${levy_type}`);
    }

    // Create packet metadata
    const packetMetadata = {
      case_number: caseData.case_number,
      debtor_name: caseData.debtor_name,
      levy_type,
      enforcement_action_id,
      balance_total: balance.balance_total,
      generated_at: new Date().toISOString(),
      documents: documents.map((d) => d.document_id),
      requires_notary: include_notary_placeholder,
      michigan_pleading_format: true,
    };

    // Create filing job record
    const { data: filingJob, error: filingError } = await supabase
      .from("filing_jobs")
      .insert({
        case_id,
        filing_type: levy_type,
        jurisdiction: caseData.judgment_state,
        status: include_notary_placeholder ? "draft" : "ready",
        payload_json: packetMetadata,
      })
      .select()
      .single();

    if (filingError) {
      console.error("Error creating filing job:", filingError);
    }

    const response = {
      success: true,
      packet_name: packetName,
      filing_job_id: filingJob?.id,
      case_id,
      enforcement_action_id,
      levy_type,
      documents_generated: documents.length,
      documents,
      balance_snapshot: balance,
      requires_notary: include_notary_placeholder,
      next_steps: include_notary_placeholder
        ? "Packet created. Requires notarization before filing."
        : "Packet ready for court filing.",
    };

    console.log(`Levy packet generated: ${documents.length} documents`);

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Error in generate-levy-packet:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function generateWageGarnishmentPacket(supabase: any, caseData: any, enforcementData: any, balance: any) {
  const documents = [];

  // 1. Writ of Garnishment
  const writTemplate = await getTemplateByName(supabase, "Writ of Garnishment");
  if (writTemplate) {
    const writDoc = await generateDocumentFromTemplate(
      supabase,
      caseData.id,
      writTemplate.id,
      {
        levy_type: "wage_garnishment",
        employer_name: enforcementData.asset?.employer_name || "Employer Name",
        employer_address: enforcementData.asset?.employer_address || "Employer Address",
        garnishment_percent: calculateGarnishmentPercent(enforcementData.asset?.estimated_income || 0),
        balance_amount: balance.balance_total,
      }
    );
    documents.push({ name: "Writ of Garnishment", document_id: writDoc.id, requires_notary: false });
  }

  // 2. Request and Writ (Michigan Form MC-12)
  const requestTemplate = await getTemplateByName(supabase, "Request and Writ");
  if (requestTemplate) {
    const requestDoc = await generateDocumentFromTemplate(
      supabase,
      caseData.id,
      requestTemplate.id,
      { levy_type: "wage_garnishment", balance_amount: balance.balance_total }
    );
    documents.push({ name: "Request and Writ (MC-12)", document_id: requestDoc.id, requires_notary: false });
  }

  // 3. Disclosure Notice (Michigan requirement)
  const disclosureTemplate = await getTemplateByName(supabase, "Garnishment Disclosure");
  if (disclosureTemplate) {
    const disclosureDoc = await generateDocumentFromTemplate(
      supabase,
      caseData.id,
      disclosureTemplate.id,
      { levy_type: "wage_garnishment" }
    );
    documents.push({ name: "Disclosure Notice", document_id: disclosureDoc.id, requires_notary: false });
  }

  return documents;
}

async function generateBankLevyPacket(supabase: any, caseData: any, enforcementData: any, balance: any) {
  const documents = [];

  // 1. Writ of Execution
  const writTemplate = await getTemplateByName(supabase, "Writ of Execution");
  if (writTemplate) {
    const writDoc = await generateDocumentFromTemplate(
      supabase,
      caseData.id,
      writTemplate.id,
      {
        levy_type: "bank_levy",
        bank_name: enforcementData.asset?.bank_name || "Financial Institution",
        account_last4: enforcementData.asset?.account_number_last4 || "****",
        levy_amount: Math.min(enforcementData.levy_amount || balance.balance_total, balance.balance_total),
      }
    );
    documents.push({ name: "Writ of Execution", document_id: writDoc.id, requires_notary: false });
  }

  // 2. Notice to Financial Institution
  const noticeTemplate = await getTemplateByName(supabase, "Bank Levy Notice");
  if (noticeTemplate) {
    const noticeDoc = await generateDocumentFromTemplate(
      supabase,
      caseData.id,
      noticeTemplate.id,
      { levy_type: "bank_levy", bank_name: enforcementData.asset?.bank_name }
    );
    documents.push({ name: "Notice to Financial Institution", document_id: noticeDoc.id, requires_notary: false });
  }

  return documents;
}

async function generatePropertyExecutionPacket(supabase: any, caseData: any, enforcementData: any, balance: any) {
  const documents = [];

  // 1. Writ of Execution on Property
  const writTemplate = await getTemplateByName(supabase, "Writ of Execution");
  if (writTemplate) {
    const writDoc = await generateDocumentFromTemplate(
      supabase,
      caseData.id,
      writTemplate.id,
      {
        levy_type: "property_execution",
        property_address: enforcementData.asset?.property_address || "Property Address",
        property_value: enforcementData.asset?.estimated_value || 0,
      }
    );
    documents.push({ name: "Writ of Execution - Property", document_id: writDoc.id, requires_notary: false });
  }

  // 2. Sheriff's Instructions
  const instructionsTemplate = await getTemplateByName(supabase, "Sheriff Instructions");
  if (instructionsTemplate) {
    const instructionsDoc = await generateDocumentFromTemplate(
      supabase,
      caseData.id,
      instructionsTemplate.id,
      { levy_type: "property_execution" }
    );
    documents.push({ name: "Sheriff's Instructions", document_id: instructionsDoc.id, requires_notary: false });
  }

  return documents;
}

async function generateVehicleSeizurePacket(supabase: any, caseData: any, enforcementData: any, balance: any) {
  const documents = [];

  // 1. Writ of Execution - Vehicle
  const writTemplate = await getTemplateByName(supabase, "Writ of Execution");
  if (writTemplate) {
    const writDoc = await generateDocumentFromTemplate(
      supabase,
      caseData.id,
      writTemplate.id,
      {
        levy_type: "vehicle_seizure",
        vehicle_description: enforcementData.asset?.description || "Vehicle",
        vehicle_value: enforcementData.asset?.estimated_value || 0,
      }
    );
    documents.push({ name: "Writ of Execution - Vehicle", document_id: writDoc.id, requires_notary: false });
  }

  return documents;
}

async function getTemplateByName(supabase: any, name: string) {
  const { data } = await supabase
    .from("document_templates")
    .select("*")
    .ilike("name", `%${name}%`)
    .eq("is_active", true)
    .limit(1)
    .single();

  return data;
}

async function generateDocumentFromTemplate(
  supabase: any,
  caseId: string,
  templateId: string,
  additionalData: any
) {
  // Invoke the generate-document function
  const response = await supabase.functions.invoke("generate-document", {
    body: {
      case_id: caseId,
      template_id: templateId,
      additional_merge_data: additionalData,
    },
  });

  if (response.error) {
    throw new Error(`Failed to generate document: ${response.error.message}`);
  }

  return response.data;
}

function calculateGarnishmentPercent(weeklyIncome: number): number {
  // Michigan garnishment: 25% of disposable earnings or amount over 30x federal minimum wage
  const federalMinWage = 7.25;
  const minExempt = 30 * federalMinWage; // $217.50/week
  const percentExempt = weeklyIncome * 0.75;
  const exemptAmount = Math.max(minExempt, percentExempt);
  const garnishableAmount = Math.max(0, weeklyIncome - exemptAmount);
  return weeklyIncome > 0 ? (garnishableAmount / weeklyIncome) * 100 : 0;
}
