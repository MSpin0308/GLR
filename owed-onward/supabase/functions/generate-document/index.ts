import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import PizZip from "https://esm.sh/pizzip@3.1.7";
import Docxtemplater from "https://esm.sh/docxtemplater@3.50.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface GenerateDocumentRequest {
  template_id: string;
  case_id?: string;
  case_ids?: string[]; // Support batch generation with multiple cases
  organization_id?: string;
  asset_id?: string;
  document_type?: string;
  override_fields?: Record<string, any>;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      {
        global: {
          headers: { Authorization: authHeader }
        }
      }
    );

    const { template_id, case_id, case_ids, organization_id, asset_id, document_type, override_fields } = await req.json() as GenerateDocumentRequest;

    // Support both single case_id and batch case_ids
    const allCaseIds = case_ids && case_ids.length > 0 ? case_ids : (case_id ? [case_id] : []);
    const isBatch = allCaseIds.length > 1;
    const primaryCaseId = allCaseIds[0];

    console.log(`Generating document: template=${template_id}, case(s)=${allCaseIds.join(',')}, org=${organization_id}, batch=${isBatch}`);

    // Validate that either case_id(s) or organization_id is provided
    if (allCaseIds.length === 0 && !organization_id) {
      throw new Error('Either case_id, case_ids, or organization_id must be provided');
    }

    // Authenticate user
    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();
    if (authError || !authUser) {
      throw new Error('Unauthorized');
    }

    let judgmentState: string | null = null;
    let organizationIdFromCase: string | null = null;

    // Fetch case data if case_id(s) provided (for case-level documents)
    if (primaryCaseId) {
      console.log('Fetching primary case for state:', primaryCaseId);
      const { data: caseData, error: caseError } = await supabaseAdmin
        .from('cases')
        .select('judgment_state, organization_id')
        .eq('id', primaryCaseId)
        .single();

      if (caseError || !caseData) {
        console.error('Case fetch error:', caseError);
        return new Response(JSON.stringify({ error: 'Case not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      judgmentState = caseData.judgment_state;
      organizationIdFromCase = caseData.organization_id;
      console.log('Case judgment state:', judgmentState);
    }

    // Fetch template (with state-specific logic)
    console.log('Fetching template:', template_id, 'for state:', judgmentState);
    const { data: template, error: templateError } = await supabaseAdmin
      .from('document_templates')
      .select('*')
      .eq('id', template_id)
      .single();

    if (templateError || !template) {
      console.error('Template fetch error:', templateError);
      return new Response(JSON.stringify({ error: 'Template not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify template matches case state (if template is state-specific and we have a case)
    if (primaryCaseId && template.state && template.state !== judgmentState) {
      console.error(`Template state mismatch: template=${template.state}, case=${judgmentState}`);
      return new Response(JSON.stringify({ 
        error: `Template is for ${template.state} but case is in ${judgmentState}. Please select a ${judgmentState}-specific template.` 
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Gather merge data (organization-level or case-level)
    let mergeData: any;
    
    if (primaryCaseId) {
      if (isBatch) {
        console.log('Gathering batch merge data for cases:', allCaseIds.join(','));
        mergeData = await gatherBatchMergeData(supabaseAdmin, allCaseIds, override_fields);
      } else {
        console.log('Gathering case-level merge data for case:', primaryCaseId);
        mergeData = await gatherMergeData(supabaseAdmin, primaryCaseId, asset_id, override_fields);
      }
    } else if (organization_id) {
      console.log('Gathering organization-level merge data for org:', organization_id);
      mergeData = await gatherOrganizationMergeData(supabaseAdmin, organization_id, override_fields);
    }

    // Apply override fields if provided
    const finalData = { ...mergeData, ...(override_fields || {}) };

    console.log('Processing template with merge fields');

    // Generate filename and path
    const timestamp = new Date().toISOString().split('T')[0];
    const entityId = primaryCaseId || organization_id;
    const batchSuffix = isBatch ? `_batch_${allCaseIds.length}` : '';
    const fileName = `${template.document_type}_${entityId}${batchSuffix}_${timestamp}.docx`;
    const filePath = primaryCaseId ? `contracts/${fileName}` : `partner-contracts/${fileName}`;

    let processedDoc: Uint8Array;

    // Check storage type and process accordingly
    if (template.storage_type === 'database') {
      console.log('Processing database-stored HTML template');
      
      // Get HTML content from template
      let htmlContent = template.template_content || '';
      
      // Replace merge fields in HTML
      for (const [key, value] of Object.entries(finalData)) {
        const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
        htmlContent = htmlContent.replace(regex, String(value || ''));
      }

      // For now, we'll convert HTML to a simple text document
      // In the future, you could use a library like puppeteer to convert HTML to PDF
      // For demonstration, we'll create a basic DOCX with the HTML content
      const textContent = htmlContent.replace(/<[^>]*>/g, '\n'); // Strip HTML tags
      const encoder = new TextEncoder();
      processedDoc = encoder.encode(textContent);
      
    } else {
      // Original file-based flow
      console.log('Downloading template file from storage:', template.template_file_path);
      const { data: templateFile, error: downloadError } = await supabaseAdmin.storage
        .from('document-templates')
        .download(template.template_file_path);

      if (downloadError || !templateFile) {
        console.error('Template file download error:', downloadError);
        return new Response(JSON.stringify({ error: 'Template file not found in storage' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Process Word template with merge fields
      processedDoc = await processWordTemplate(templateFile, finalData, { 
        isBatch,
        templatePath: template.template_file_path,
      });
    }

    // Upload to storage
    console.log('Uploading document to storage:', filePath);
    const { error: uploadError } = await supabaseAdmin.storage
      .from('documents')
      .upload(filePath, processedDoc, {
        contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        upsert: true,
      });

    if (uploadError) {
      console.error('Storage upload error:', uploadError);
      throw new Error(`Failed to upload document: ${uploadError.message}`);
    }

    console.log(`Document uploaded to storage: ${filePath}`);

    // Insert document record
    console.log('Creating document record in database');
    const { data: document, error: insertError } = await supabaseAdmin
      .from('documents')
      .insert({
        case_id: primaryCaseId || null,
        organization_id: organization_id || organizationIdFromCase || mergeData.organization_id,
        document_type: document_type || template.document_type,
        file_name: fileName,
        file_path: filePath,
        mime_type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        uploaded_by: authUser.id,
        template_id,
        generation_method: 'template',
        merge_data: finalData,
        requires_signature: true,
        requires_notary: template.requires_notary,
        generated_at: new Date().toISOString(),
        related_case_ids: isBatch ? allCaseIds : [],
      })
      .select()
      .single();

    if (insertError) {
      console.error('Document insert error:', insertError);
      throw new Error(`Failed to create document record: ${insertError.message}`);
    }

    console.log(`Document generated successfully: ${document.id}`);

    return new Response(
      JSON.stringify({
        success: true,
        document_id: document.id,
        file_path: filePath,
        file_name: fileName,
        requires_notary: template.requires_notary,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Document generation error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Process Word template with merge fields using docxtemplater
async function processWordTemplate(
  templateFile: Blob,
  mergeData: any,
  options?: { isBatch?: boolean; templatePath?: string }
): Promise<Uint8Array> {
  const renderDocx = (arrayBuffer: ArrayBuffer, mutateZip?: (zip: PizZip) => void) => {
    const zip = new PizZip(arrayBuffer);
    mutateZip?.(zip);

    const doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
      nullGetter: () => '',
      delimiters: {
        start: '{{',
        end: '}}',
      },
    });

    doc.render(mergeData);

    return doc.getZip().generate({
      type: 'uint8array',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
  };

  const findClosingTagMismatch = (error: any) => {
    const nestedErrors = error?.properties?.errors || [];
    for (const e of nestedErrors) {
      const p = e?.properties;
      if (p?.id === 'closing_tag_does_not_match_opening_tag') {
        return {
          openingtag: p.openingtag as string,
          closingtag: p.closingtag as string,
          file: p.file as string,
        };
      }
    }

    const p = error?.properties;
    if (p?.id === 'closing_tag_does_not_match_opening_tag') {
      return {
        openingtag: p.openingtag as string,
        closingtag: p.closingtag as string,
        file: p.file as string,
      };
    }

    return null;
  };

  const autoFixEachClosingTag = (zip: PizZip, openingtag: string, closingtag: string) => {
    // Example broken template:
    //   {{#each cases}} ... {{/each}}
    // Docxtemplater expects the closer to match the opener: {{/each cases}}
    if (!openingtag?.startsWith('each ') || closingtag !== 'each') return false;

    const listName = openingtag.slice('each '.length).trim();
    if (!listName) return false;

    const xmlPath = 'word/document.xml';
    const xmlFile = zip.file(xmlPath);
    if (!xmlFile) return false;

    const xml = xmlFile.asText();
    const badCloser = '{{/each}}';
    const goodCloser = `{{/each ${listName}}}`;

    if (!xml.includes(badCloser) || xml.includes(goodCloser)) return false;

    zip.file(xmlPath, xml.split(badCloser).join(goodCloser));
    return true;
  };

  try {
    console.log('Processing Word template with docxtemplater');
    console.log('Available merge data keys:', Object.keys(mergeData).join(', '));

    const arrayBuffer = await templateFile.arrayBuffer();
    const buffer = renderDocx(arrayBuffer);

    console.log('Successfully processed merge fields in Word template');
    return buffer;
  } catch (error: any) {
    const mismatch = findClosingTagMismatch(error);

    if (mismatch) {
      console.warn(
        `Template tag mismatch detected in ${mismatch.file || 'docx'} (opening: "${mismatch.openingtag}", closing: "${mismatch.closingtag}"). Attempting auto-fix...`
      );

      try {
        const arrayBuffer = await templateFile.arrayBuffer();
        const buffer = renderDocx(arrayBuffer, (zip) => {
          const fixed = autoFixEachClosingTag(zip, mismatch.openingtag, mismatch.closingtag);
          if (!fixed) {
            throw new Error('Auto-fix not applicable');
          }
        });

        console.log('Successfully processed Word template after auto-fix');
        return buffer;
      } catch (retryError: any) {
        console.error('Auto-fix retry failed:', retryError);
        // Fall through to throw a helpful error below
      }

      throw new Error(
        `Template processing failed: the batch contract template has a mismatched loop tag. If you see {{#each cases}} then it must close with {{/each cases}} (not {{/each}}). Template: ${options?.templatePath || 'unknown'}`
      );
    }

    console.error('Error processing Word template with docxtemplater:', error);
    console.error('Error details:', error.properties);
    throw new Error(`Template processing failed: ${error.message}`);
  }
}

async function gatherMergeData(supabase: any, case_id: string, asset_id?: string, override_fields?: any) {
  // Fetch system settings for assignee business information
  const { data: businessSettings } = await supabase
    .from('system_settings')
    .select('setting_key, setting_value')
    .in('setting_key', ['business_name', 'business_address', 'business_phone', 'business_email']);
  
  const systemSettings: Record<string, any> = {};
  businessSettings?.forEach((setting: any) => {
    systemSettings[setting.setting_key] = setting.setting_value;
  });

  // Fetch case with relations
  const { data: caseData, error: caseError } = await supabase
    .from('cases')
    .select(`
      *,
      organization:organizations!cases_organization_id_fkey(*),
      creditor:profiles!cases_creditor_id_fkey(*),
      staff:profiles!cases_assigned_staff_id_fkey(*)
    `)
    .eq('id', case_id)
    .single();

  if (caseError) throw new Error(`Case not found: ${caseError.message}`);

  // Fetch current balance
  const { data: balanceData } = await supabase
    .from('balance_ledger')
    .select('*')
    .eq('case_id', case_id)
    .order('transaction_date', { ascending: false })
    .limit(1)
    .maybeSingle();

  // Fetch all payments for totals
  const { data: payments } = await supabase
    .from('payments')
    .select('*')
    .eq('case_id', case_id)
    .eq('payment_status', 'completed')
    .order('payment_date', { ascending: false });

  // Calculate total paid
  const totalPaid = payments?.reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0) || 0;

  // Fetch last payment
  const lastPayment = payments && payments.length > 0 ? payments[0] : null;

  // Fetch payment plan
  const { data: paymentPlan } = await supabase
    .from('payment_plans')
    .select('*')
    .eq('case_id', case_id)
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  // Fetch asset if provided
  let assetData = null;
  if (asset_id) {
    const { data } = await supabase
      .from('debtor_assets')
      .select('*')
      .eq('id', asset_id)
      .single();
    assetData = data;
  }

  // Fetch interest rule for state
  const { data: interestRule } = await supabase
    .from('interest_rules')
    .select('*')
    .eq('state', caseData.judgment_state)
    .eq('is_active', true)
    .order('effective_start', { ascending: false })
    .limit(1)
    .maybeSingle();

  // Helper functions
  const formatCurrency = (amount: any) => {
    const num = Number(amount || 0);
    return `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatDate = (date: any) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  // PHASE 3.3: Enforcement-specific calculations
  const calculateGarnishmentPercentage = () => {
    // Michigan law: 25% of disposable income or federal minimum (whichever is greater)
    return 25;
  };

  const calculateResponseDueDate = () => {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 14);
    return formatDate(dueDate);
  };

  const calculatePeriodicAmount = (estimatedIncome: any, frequency: string = 'biweekly') => {
    const income = Number(estimatedIncome || 0);
    const garnishmentRate = 0.25; // 25%
    
    if (frequency === 'weekly') return formatCurrency(income * garnishmentRate);
    if (frequency === 'biweekly') return formatCurrency(income * garnishmentRate);
    if (frequency === 'monthly') return formatCurrency(income * garnishmentRate);
    
    return formatCurrency(income * garnishmentRate);
  };

  // Discovery-specific date calculations
  const calculateExaminationDate = (daysAhead: number) => {
    const examDate = new Date();
    examDate.setDate(examDate.getDate() + daysAhead);
    return formatDate(examDate);
  };

  const calculateDeadlineDate = (daysAhead: number) => {
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + daysAhead);
    return formatDate(deadline);
  };

  const formatOrgAddress = (org: any) => {
    if (!org) return 'N/A';
    const parts = [
      org.address_line1,
      org.address_line2,
      [org.city, org.state].filter(Boolean).join(', '),
      org.zip_code
    ].filter(Boolean);
    return parts.join(', ');
  };

  const formatDebtorAddress = (c: any) => {
    const parts = [
      c.debtor_address_line1,
      c.debtor_address_line2,
      [c.debtor_city, c.debtor_state].filter(Boolean).join(', '),
      c.debtor_zip_code
    ].filter(Boolean);
    return parts.join(', ') || 'N/A';
  };

  // Days since last payment
  const daysSinceLastPayment = lastPayment 
    ? Math.floor((Date.now() - new Date(lastPayment.payment_date).getTime()) / (1000 * 60 * 60 * 24))
    : null;

  // Build merge data object with all possible fields
  const mergeData = {
    // Case Information
    case_id: caseData.id,
    case_number: caseData.case_number || 'N/A',
    court_case_number: caseData.court_case_number || 'N/A',
    court_name: caseData.court_name || 'N/A',
    judgment_date: formatDate(caseData.judgment_date),
    judgment_state: caseData.judgment_state || 'N/A',
    original_judgment_amount: formatCurrency(caseData.original_judgment_amount),
    assignment_type: caseData.assignment_type || 'contingency',
    assignment_date: formatDate(new Date()),

    // Debtor Information (Defendant in court documents)
    debtor_name: caseData.debtor_name || 'N/A',
    debtor_address: formatDebtorAddress(caseData),
    debtor_address_line1: caseData.debtor_address_line1 || '',
    debtor_address_line2: caseData.debtor_address_line2 || '',
    debtor_city: caseData.debtor_city || '',
    debtor_state: caseData.debtor_state || '',
    debtor_zip_code: caseData.debtor_zip_code || '',
    debtor_phone: caseData.debtor_phone || 'N/A',
    debtor_email: caseData.debtor_email || 'N/A',
    // Court terminology aliases
    defendant_name: caseData.debtor_name || 'N/A',
    defendant_address: formatDebtorAddress(caseData),

    // Helper to strip "- Individual" suffix from organization names
    cleanOrgName: (name: string) => name?.replace(/\s*-\s*Individual$/i, '').trim() || '',

    // Creditor/Organization Information (Original Judgment Holder / Plaintiff / Assignor)
    organization_id: caseData.organization?.id,
    // Clean name for court documents (strips "- Individual")
    creditor_company_name: (caseData.organization?.name || 'N/A').replace(/\s*-\s*Individual$/i, '').trim(),
    plaintiff_name: (caseData.organization?.name || 'N/A').replace(/\s*-\s*Individual$/i, '').trim(),
    assignor_name: (caseData.organization?.name || 'N/A').replace(/\s*-\s*Individual$/i, '').trim(),
    assignor_company_name: (caseData.organization?.name || 'N/A').replace(/\s*-\s*Individual$/i, '').trim(),
    // Full organization address
    creditor_company_address: formatOrgAddress(caseData.organization),
    plaintiff_address: formatOrgAddress(caseData.organization),
    assignor_address: formatOrgAddress(caseData.organization),
    creditor_company_address_line1: caseData.organization?.address_line1 || '',
    creditor_company_address_line2: caseData.organization?.address_line2 || '',
    creditor_company_city: caseData.organization?.city || '',
    creditor_company_state: caseData.organization?.state || '',
    creditor_company_zip_code: caseData.organization?.zip_code || '',
    // Creditor representative (person signing on behalf of creditor/assignor)
    creditor_representative_name: caseData.creditor_representative_name || caseData.creditor?.full_name || 'N/A',
    creditor_representative_title: caseData.creditor_representative_title || 'Authorized Representative',
    assignor_representative_name: caseData.creditor_representative_name || caseData.creditor?.full_name || 'N/A',
    assignor_representative_title: caseData.creditor_representative_title || 'Authorized Representative',

    // Financial Details
    current_balance_principal: formatCurrency(balanceData?.balance_principal || caseData.original_judgment_amount),
    current_balance_interest: formatCurrency(balanceData?.balance_interest || 0),
    current_balance_costs: formatCurrency(balanceData?.balance_costs || 0),
    current_balance_total: formatCurrency(balanceData?.balance_total || caseData.original_judgment_amount),
    total_paid_to_date: formatCurrency(totalPaid),
    
    // ENFORCEMENT AMOUNT - This is what should be used in all writs/garnishments
    // It's the total amount owed including interest and recoverable costs
    enforcement_amount: formatCurrency(balanceData?.balance_total || caseData.original_judgment_amount),
    enforcement_amount_principal: formatCurrency(balanceData?.balance_principal || caseData.original_judgment_amount),
    enforcement_amount_interest: formatCurrency(balanceData?.balance_interest || 0),
    enforcement_amount_costs: formatCurrency(balanceData?.balance_costs || 0),
    
    // Interest Information
    interest_rate: interestRule?.annual_rate ? `${interestRule.annual_rate}%` : 'Statutory Rate',
    interest_clause_text: caseData.written_interest_clause_text || 
      `Interest shall accrue at the statutory rate of ${interestRule?.annual_rate || 'applicable'}% per annum from the judgment date until paid in full.`,

    // Payment Plan Information
    payment_plan_active: paymentPlan ? 'Yes' : 'No',
    payment_plan_amount: paymentPlan ? formatCurrency(paymentPlan.installment_amount) : 'N/A',
    payment_plan_frequency: paymentPlan?.frequency || 'N/A',
    payment_plan_start_date: paymentPlan ? formatDate(paymentPlan.start_date) : 'N/A',

    // Last Payment
    last_payment_amount: lastPayment ? formatCurrency(lastPayment.amount) : 'None',
    last_payment_date: lastPayment ? formatDate(lastPayment.payment_date) : 'N/A',
    days_since_last_payment: daysSinceLastPayment !== null ? daysSinceLastPayment.toString() : 'N/A',

    // PHASE 3.3: Enforcement-specific merge fields
    garnishment_percentage: calculateGarnishmentPercentage(),
    response_due_date: calculateResponseDueDate(),
    periodic_amount: assetData?.estimated_income 
      ? calculatePeriodicAmount(assetData.estimated_income, assetData.income_frequency || 'biweekly')
      : 'N/A',
    employer_name: assetData?.employer_name || 'N/A',
    employer_address: assetData?.employer_address || 'N/A',
    bank_name: assetData?.bank_name || 'N/A',
    bank_address: assetData?.description || 'N/A',
    account_last4: assetData?.account_number_last4 || 'XXXX',
    account_type: assetData?.account_type || 'N/A',
    property_address: assetData?.property_address || 'N/A',
    property_county: caseData.judgment_state === 'MI' ? extractCounty(caseData.court_name) : 'N/A',
    court_county: extractCounty(caseData.court_name),
    garnishment_start_date: formatDate(new Date()),
    garnishment_date: formatDate(new Date()),
    recording_date: formatDate(new Date()),
    pay_frequency: assetData?.income_frequency || 'biweekly',

    // Asset Information (if provided)
    asset_description: assetData?.description || 'N/A',
    asset_type: assetData?.asset_type || 'N/A',
    asset_value: assetData ? formatCurrency(assetData.estimated_value) : 'N/A',

    // Contract-specific fields
    purchase_amount: formatCurrency(caseData.purchase_amount || 0),
    commission_rate: caseData.commission_rate_snapshot ? `${caseData.commission_rate_snapshot}%` : 'Per Agreement',
    outright_purchase_price: formatCurrency(caseData.outright_purchase_price || 0),
    finance_charge_rate: caseData.finance_charge_rate ? `${caseData.finance_charge_rate}%` : 'N/A',

    // Dates
    today_date: formatDate(new Date()),
    current_year: new Date().getFullYear().toString(),
    current_day: new Date().getDate().toString(),
    current_month: new Date().toLocaleDateString('en-US', { month: 'long' }),

    // Staff Assignment
    assigned_staff_name: caseData.staff?.full_name || 'Unassigned',
    assigned_staff_email: caseData.staff?.email || 'N/A',

    // === NEW DISCOVERY MERGE FIELDS ===
    // Court/Pleading Fields
    court_state: caseData.judgment_state || 'N/A',
    court_branch: caseData.court_name || 'N/A',
    civil_case_number: caseData.court_case_number || caseData.case_number || 'N/A',
    judgment_creditor_name: systemSettings.business_name || 'Great Lakes Recovery Solutions',
    judgment_debtor_name: caseData.debtor_name || 'N/A',
    award_date: formatDate(caseData.judgment_date),
    your_business_name: systemSettings.business_name || 'Great Lakes Recovery Solutions',
    your_name: caseData.staff?.full_name || systemSettings.business_name || 'N/A',
    your_address: systemSettings.business_address || '[To Be Added]',
    your_phone: systemSettings.business_phone || '[To Be Added]',
    your_email: systemSettings.business_email || '[To Be Added]',

    // Discovery-Specific Fields
    examination_date: override_fields?.examination_date || calculateExaminationDate(14),
    examination_time: override_fields?.examination_time || '10:00 AM',
    examination_location: override_fields?.examination_location || caseData.court_name || 'To Be Determined',
    interrogatory_deadline_days: '28',
    interrogatory_deadline_date: calculateDeadlineDate(28),
    subpoena_return_date: calculateDeadlineDate(21),
    documents_requested: override_fields?.documents_requested || 'All financial records, bank statements, pay stubs, tax returns, and asset documentation',
    turnover_property_description: override_fields?.turnover_property_description || 'Non-exempt assets subject to execution',
    discovery_request_number: override_fields?.discovery_request_number || '1',

    // Sheriff/Service Fields
    target_name: override_fields?.target_name || assetData?.employer_name || assetData?.bank_name || caseData.debtor_name || 'N/A',
    target_address: override_fields?.target_address || assetData?.employer_address || assetData?.property_address || formatDebtorAddress(caseData),
    sheriff_department: override_fields?.sheriff_department || `${extractCounty(caseData.court_name)} County Sheriff`,
    sheriff_address: override_fields?.sheriff_address || `${extractCounty(caseData.court_name)} County Sheriff's Office`,
    service_address: override_fields?.service_address || formatDebtorAddress(caseData),
    process_server_name: override_fields?.process_server_name || 'To Be Assigned',
    service_instructions: override_fields?.service_instructions || 'Personal service required',
    
    // Proof of Service Fields
    server_name: override_fields?.server_name || 'To Be Completed',
    server_address: override_fields?.server_address || 'To Be Completed',
    service_method: override_fields?.service_method || 'Personal Service',
    service_date: override_fields?.service_date || formatDate(new Date()),
    person_served: override_fields?.person_served || caseData.debtor_name || 'N/A',

    // Alias fields for template compatibility (strip "- Individual")
    creditor_name: (caseData.organization?.name || 'N/A').replace(/\s*-\s*Individual$/i, '').trim(),
    judgment_amount: formatCurrency(caseData.original_judgment_amount),
    
    // Additional plaintiff/assignor aliases for court documents
    plaintiff_company_name: (caseData.organization?.name || 'N/A').replace(/\s*-\s*Individual$/i, '').trim(),
    
    // Override fields
    ...override_fields,
  };

  return mergeData;
}

// Helper to extract county from court name
function extractCounty(courtName: string): string {
  if (!courtName) return 'N/A';
  
  // Common patterns: "Wayne County Circuit Court", "Kent County District Court"
  const match = courtName.match(/^(\w+)\s+County/i);
  if (match) return match[1];
  
  return 'N/A';
}

// New function: Gather organization-level merge data (for partner contracts, etc.)
async function gatherOrganizationMergeData(supabase: any, organization_id: string, override_fields?: any) {
  // Fetch system settings for assignee business information
  const { data: businessSettings } = await supabase
    .from('system_settings')
    .select('setting_key, setting_value')
    .in('setting_key', ['business_name', 'business_address', 'business_phone', 'business_email']);
  
  const systemSettings: Record<string, any> = {};
  businessSettings?.forEach((setting: any) => {
    systemSettings[setting.setting_key] = setting.setting_value;
  });

  // Fetch organization data
  const { data: orgData, error: orgError } = await supabase
    .from('organizations')
    .select('*')
    .eq('id', organization_id)
    .single();

  if (orgError) throw new Error(`Organization not found: ${orgError.message}`);

  const formatDate = (date: any) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const formatAddress = (org: any) => {
    if (!org) return 'N/A';
    const parts = [
      org.address_line1,
      org.address_line2,
      [org.city, org.state].filter(Boolean).join(', '),
      org.zip_code
    ].filter(Boolean);
    return parts.join(', ');
  };

  // Build merge data for organization-level documents
  const mergeData = {
    // Organization Information
    organization_id: orgData.id,
    organization_name: orgData.name || 'N/A',
    contact_name: orgData.contact_name || 'N/A',
    contact_email: orgData.contact_email || 'N/A',
    contact_phone: orgData.contact_phone || 'N/A',
    address_line1: orgData.address_line1 || '',
    address_line2: orgData.address_line2 || '',
    city: orgData.city || '',
    state: orgData.state || '',
    zip_code: orgData.zip_code || '',
    organization_address: formatAddress(orgData),
    tax_id: orgData.tax_id || 'N/A',
    
    // Partner-specific Information
    partner_type: orgData.partner_type || 'client',
    industry_type: orgData.industry_type || 'N/A',
    referral_code: orgData.referral_code || 'N/A',
    referral_commission_rate: orgData.referral_commission_rate || 15,
    partner_activated_at: orgData.partner_activated_at ? formatDate(orgData.partner_activated_at) : 'N/A',
    
    // Assignee Information (Great Lakes Recovery Solutions)
    assignee_company_name: systemSettings.business_name || 'Great Lakes Recovery Solutions',
    assignee_address: systemSettings.business_address || '[To Be Added]',
    assignee_phone: systemSettings.business_phone || '[To Be Added]',
    assignee_email: systemSettings.business_email || '[To Be Added]',
    
    // Dates
    today_date: formatDate(new Date()),
    current_year: new Date().getFullYear().toString(),
    agreement_date: formatDate(new Date()),
    
    // Override fields
    ...override_fields,
  };

  return mergeData;
}

// New function: Gather batch merge data for multiple cases (batch contract generation)
async function gatherBatchMergeData(supabase: any, case_ids: string[], override_fields?: any) {
  if (!case_ids || case_ids.length === 0) {
    throw new Error('No case IDs provided for batch merge');
  }

  // Fetch system settings
  const { data: businessSettings } = await supabase
    .from('system_settings')
    .select('setting_key, setting_value')
    .in('setting_key', ['business_name', 'business_address', 'business_phone', 'business_email']);
  
  const systemSettings: Record<string, any> = {};
  businessSettings?.forEach((setting: any) => {
    systemSettings[setting.setting_key] = setting.setting_value;
  });

  // Fetch all cases with their organizations
  const { data: casesData, error: casesError } = await supabase
    .from('cases')
    .select(`
      *,
      organization:organizations!cases_organization_id_fkey(*),
      creditor:profiles!cases_creditor_id_fkey(*)
    `)
    .in('id', case_ids)
    .order('created_at', { ascending: true });

  if (casesError || !casesData || casesData.length === 0) {
    throw new Error(`Cases not found: ${casesError?.message || 'No data'}`);
  }

  // Helper functions
  const formatCurrency = (amount: any) => {
    const num = Number(amount || 0);
    return `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatDate = (date: any) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const formatOrgAddress = (org: any) => {
    if (!org) return 'N/A';
    const parts = [
      org.address_line1,
      org.address_line2,
      [org.city, org.state].filter(Boolean).join(', '),
      org.zip_code
    ].filter(Boolean);
    return parts.join(', ');
  };

  // Get the primary case (first one) for organization info
  const primaryCase = casesData[0];
  const org = primaryCase.organization;

  // Calculate totals
  const totalJudgmentAmount = casesData.reduce((sum: number, c: any) => sum + Number(c.original_judgment_amount || 0), 0);
  const caseCount = casesData.length;

  // Build case list for template (debtors and amounts)
  const caseList = casesData.map((c: any, idx: number) => ({
    index: idx + 1,
    case_number: c.case_number || 'N/A',
    debtor_name: c.debtor_name || 'N/A',
    judgment_amount: formatCurrency(c.original_judgment_amount),
    judgment_date: formatDate(c.judgment_date),
    court_case_number: c.court_case_number || 'N/A',
  }));

  // Build formatted case list string for simple templates
  const caseListFormatted = caseList
    .map((c: any) => `${c.index}. ${c.debtor_name} - ${c.judgment_amount} (Case #${c.case_number})`)
    .join('\n');

  // Build merge data object
  const mergeData = {
    // Batch-specific fields
    is_batch: true,
    case_count: caseCount.toString(),
    total_cases: caseCount.toString(),
    total_judgment_amount: formatCurrency(totalJudgmentAmount),
    case_list: caseList,
    cases: caseList,
    case_list_formatted: caseListFormatted,
    
    // All case IDs (for reference)
    case_ids: case_ids.join(', '),
    
    // Primary case info (for documents that need a single reference)
    primary_case_number: primaryCase.case_number || 'N/A',
    primary_debtor_name: primaryCase.debtor_name || 'N/A',
    
    // Organization/Creditor Information (shared across batch)
    organization_id: org?.id,
    creditor_company_name: (org?.name || 'N/A').replace(/\s*-\s*Individual$/i, '').trim(),
    assignor_name: (org?.name || 'N/A').replace(/\s*-\s*Individual$/i, '').trim(),
    assignor_company_name: (org?.name || 'N/A').replace(/\s*-\s*Individual$/i, '').trim(),
    creditor_company_address: formatOrgAddress(org),
    assignor_address: formatOrgAddress(org),
    creditor_company_city: org?.city || '',
    creditor_company_state: org?.state || '',
    creditor_company_zip_code: org?.zip_code || '',
    
    // Creditor representative
    creditor_representative_name: primaryCase.creditor_representative_name || primaryCase.creditor?.full_name || 'N/A',
    creditor_representative_title: primaryCase.creditor_representative_title || 'Authorized Representative',
    
    // Assignee Information (Great Lakes Recovery Solutions)
    assignee_company_name: systemSettings.business_name || 'Great Lakes Recovery Solutions',
    assignee_address: systemSettings.business_address || '[To Be Added]',
    assignee_phone: systemSettings.business_phone || '[To Be Added]',
    assignee_email: systemSettings.business_email || '[To Be Added]',
    
    // Contract fields
    assignment_type: primaryCase.assignment_type || 'contingency',
    commission_rate: primaryCase.commission_rate_snapshot ? `${primaryCase.commission_rate_snapshot}%` : 'Per Agreement',
    
    // Dates
    today_date: formatDate(new Date()),
    current_year: new Date().getFullYear().toString(),
    agreement_date: formatDate(new Date()),
    assignment_date: formatDate(new Date()),
    
    // Override fields
    ...override_fields,
  };

  return mergeData;
}
