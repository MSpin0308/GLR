/**
 * Bulk Intake Template Generator
 * 
 * Generates CSV templates for bulk case submission with all required and optional fields
 * Supports 90+ fields organized into 15 categories per ChatGPT-optimized structure
 */

// ============================================================================
// SECTION A - CASE-LEVEL INFORMATION
// ============================================================================
const CASE_LEVEL_FIELDS = [
  { key: 'case_reference_id', label: 'Case Reference ID (Your Internal ID)', required: false },
  { key: 'judgment_amount', label: 'Judgment Amount *', required: true },
  { key: 'judgment_date', label: 'Judgment Date (MM/DD/YYYY) *', required: true },
  { key: 'court_name', label: 'Court Name', required: false },
  { key: 'court_type', label: 'Court Type (District/Circuit/Small Claims)', required: false },
  { key: 'court_case_number', label: 'Court Case Number (Strongly Recommended)', required: false },
  { key: 'judgment_state', label: 'Judgment State (2-letter) *', required: true },
  { key: 'judgment_county', label: 'Judgment County', required: false },
  { key: 'original_creditor_name', label: 'Original Creditor Name', required: false },
  { key: 'client_notes', label: 'Client Notes', required: false },
];

// ============================================================================
// SECTION B - DEBTOR IDENTITY
// ============================================================================
const DEBTOR_IDENTITY_FIELDS = [
  { key: 'debtor_first_name', label: 'Debtor First Name *', required: true },
  { key: 'debtor_middle_name', label: 'Debtor Middle Name', required: false },
  { key: 'debtor_last_name', label: 'Debtor Last Name *', required: true },
  { key: 'debtor_suffix', label: 'Debtor Suffix (Jr/Sr/III)', required: false },
  { key: 'debtor_alias_1', label: 'Debtor Alias 1', required: false },
  { key: 'debtor_alias_2', label: 'Debtor Alias 2', required: false },
  { key: 'debtor_alias_3', label: 'Debtor Alias 3', required: false },
  { key: 'debtor_dob', label: 'Date of Birth (MM/DD/YYYY)', required: false },
  { key: 'debtor_age', label: 'Approximate Age (if DOB unknown)', required: false },
  { key: 'debtor_ssn_last4', label: 'SSN Last 4 Digits', required: false },
  { key: 'debtor_ssn_full', label: 'Full SSN (if available)', required: false },
  { key: 'debtor_gender', label: 'Gender (M/F)', required: false },
  { key: 'debtor_dl_number', label: 'Driver License Number', required: false },
  { key: 'debtor_dl_state', label: 'Driver License State', required: false },
];

// ============================================================================
// SECTION C - DEBTOR CONTACT INFO
// ============================================================================
const DEBTOR_CONTACT_FIELDS = [
  { key: 'debtor_phone_1', label: 'Phone Number 1', required: false },
  { key: 'debtor_phone_2', label: 'Phone Number 2', required: false },
  { key: 'debtor_email_1', label: 'Email 1', required: false },
  { key: 'debtor_email_2', label: 'Email 2', required: false },
];

// ============================================================================
// SECTION D - RESIDENTIAL / ADDRESS HISTORY
// ============================================================================
const ADDRESS_FIELDS = [
  { key: 'current_address', label: 'Current Address *', required: true },
  { key: 'current_address_city', label: 'Current City *', required: true },
  { key: 'current_address_state', label: 'Current State (2-letter) *', required: true },
  { key: 'current_address_zip', label: 'Current ZIP *', required: true },
  { key: 'current_address_county', label: 'Current County', required: false },
  { key: 'current_address_is_owned_or_rented', label: 'Current Address Owned or Rented (own/rent/unknown)', required: false },
  { key: 'prior_address_1', label: 'Prior Address 1', required: false },
  { key: 'prior_address_1_city', label: 'Prior Address 1 City', required: false },
  { key: 'prior_address_1_state', label: 'Prior Address 1 State', required: false },
  { key: 'prior_address_1_zip', label: 'Prior Address 1 ZIP', required: false },
  { key: 'prior_address_2', label: 'Prior Address 2', required: false },
  { key: 'prior_address_2_city', label: 'Prior Address 2 City', required: false },
  { key: 'prior_address_2_state', label: 'Prior Address 2 State', required: false },
  { key: 'prior_address_2_zip', label: 'Prior Address 2 ZIP', required: false },
  { key: 'prior_address_3', label: 'Prior Address 3', required: false },
  { key: 'prior_address_3_city', label: 'Prior Address 3 City', required: false },
  { key: 'prior_address_3_state', label: 'Prior Address 3 State', required: false },
  { key: 'prior_address_3_zip', label: 'Prior Address 3 ZIP', required: false },
];

// ============================================================================
// SECTION E - EMPLOYMENT HISTORY
// ============================================================================
const EMPLOYMENT_FIELDS = [
  { key: 'current_employer_name', label: 'Current Employer Name', required: false },
  { key: 'current_employer_address', label: 'Current Employer Address', required: false },
  { key: 'current_employer_city', label: 'Current Employer City', required: false },
  { key: 'current_employer_state', label: 'Current Employer State', required: false },
  { key: 'current_employer_zip', label: 'Current Employer ZIP', required: false },
  { key: 'current_employer_phone', label: 'Current Employer Phone', required: false },
  { key: 'current_job_title', label: 'Current Job Title', required: false },
  { key: 'current_supervisor_name', label: 'Current Supervisor Name', required: false },
  { key: 'past_employer_1', label: 'Past Employer 1', required: false },
  { key: 'past_employer_2', label: 'Past Employer 2', required: false },
  { key: 'past_job_titles', label: 'Past Job Titles', required: false },
  { key: 'known_industry', label: 'Known Industry/Trade', required: false },
  { key: 'is_gig_worker', label: 'Is Gig Worker (yes/no)', required: false },
];

// ============================================================================
// SECTION F - BUSINESS ASSOCIATIONS
// ============================================================================
const BUSINESS_FIELDS = [
  { key: 'is_business_debtor', label: 'Is Business Debtor (yes/no) *', required: true },
  { key: 'business_name', label: 'Business Name', required: false },
  { key: 'dba_names', label: 'DBA Names (comma-separated)', required: false },
  { key: 'business_fein', label: 'Business FEIN/EIN', required: false },
  { key: 'business_type', label: 'Business Type (LLC/Corp/Sole Prop)', required: false },
  { key: 'business_address', label: 'Business Address', required: false },
  { key: 'business_city', label: 'Business City', required: false },
  { key: 'business_state', label: 'Business State', required: false },
  { key: 'business_zip', label: 'Business ZIP', required: false },
  { key: 'business_website', label: 'Business Website', required: false },
  { key: 'business_phone', label: 'Business Phone', required: false },
  { key: 'registered_agent_name', label: 'Registered Agent Name', required: false },
  { key: 'registered_agent_address', label: 'Registered Agent Address', required: false },
  { key: 'known_business_partners', label: 'Known Business Partners', required: false },
  { key: 'known_business_vehicles', label: 'Known Business Vehicles', required: false },
];

// ============================================================================
// SECTION G - VEHICLES (Asset Intelligence)
// ============================================================================
const VEHICLE_FIELDS = [
  { key: 'vehicle_make', label: 'Vehicle Make', required: false },
  { key: 'vehicle_model', label: 'Vehicle Model', required: false },
  { key: 'vehicle_color', label: 'Vehicle Color', required: false },
  { key: 'vehicle_year', label: 'Vehicle Year', required: false },
  { key: 'vehicle_license_plate', label: 'Vehicle License Plate', required: false },
  { key: 'vehicle_vin_number', label: 'Vehicle VIN (if known)', required: false },
];

// ============================================================================
// SECTION H - RELATIONSHIPS / HOUSEHOLD
// ============================================================================
const RELATIONSHIP_FIELDS = [
  { key: 'debtor_marital_status', label: 'Marital Status (single/married/divorced/widowed)', required: false },
  { key: 'spouse_name', label: 'Spouse Name', required: false },
  { key: 'ex_spouse_name', label: 'Ex-Spouse Name', required: false },
  { key: 'parent_names', label: 'Parent Names', required: false },
  { key: 'children_names', label: 'Children Names', required: false },
  { key: 'roommate_names', label: 'Roommate Names', required: false },
  { key: 'known_associates', label: 'Known Associates/Friends', required: false },
];

// ============================================================================
// SECTION I - FINANCIAL / BANKING CLUES
// ============================================================================
const FINANCIAL_FIELDS = [
  { key: 'known_bank_names', label: 'Known Bank Names', required: false },
  { key: 'direct_deposit_bank', label: 'Direct Deposit Bank', required: false },
  { key: 'bounced_check_bank', label: 'Bounced Check Bank', required: false },
  { key: 'known_payment_apps', label: 'Known Payment Apps (Venmo/CashApp/PayPal)', required: false },
  { key: 'payment_app_usernames', label: 'Payment App Usernames', required: false },
  { key: 'has_safe_deposit_box', label: 'Has Safe Deposit Box (yes/no/unknown)', required: false },
  { key: 'uses_cryptocurrency', label: 'Uses Cryptocurrency (platform names)', required: false },
  { key: 'known_property_address', label: 'Known Property Address', required: false },
  { key: 'property_owned_or_rented', label: 'Property Owned or Rented', required: false },
  { key: 'rental_income_amount', label: 'Rental Income Amount (monthly)', required: false },
  { key: 'tenants_or_manager', label: 'Tenants or Property Manager Names', required: false },
  { key: 'known_income_streams', label: 'Known Income Streams (commissions/royalties/etc)', required: false },
  { key: 'accounts_receivable_info', label: 'Accounts Receivable / Known Clients', required: false },
];

// ============================================================================
// SECTION J - SOCIAL MEDIA
// ============================================================================
const SOCIAL_MEDIA_FIELDS = [
  { key: 'facebook_username_or_url', label: 'Facebook Username or URL', required: false },
  { key: 'instagram_username_or_url', label: 'Instagram Username or URL', required: false },
  { key: 'tiktok_username_or_url', label: 'TikTok Username or URL', required: false },
  { key: 'linkedin_url', label: 'LinkedIn URL', required: false },
  { key: 'twitter_username_or_url', label: 'Twitter/X Username or URL', required: false },
  { key: 'youtube_channel_url', label: 'YouTube Channel URL', required: false },
  { key: 'other_social_media_links', label: 'Other Social Media Links', required: false },
];

// ============================================================================
// SECTION K - LEGAL HISTORY
// ============================================================================
const LEGAL_HISTORY_FIELDS = [
  { key: 'known_bankruptcy_info', label: 'Known Bankruptcy Info', required: false },
  { key: 'bankruptcy_chapter', label: 'Bankruptcy Chapter (7/11/13)', required: false },
  { key: 'known_divorces', label: 'Known Divorces', required: false },
  { key: 'known_court_cases', label: 'Other Known Court Cases', required: false },
  { key: 'prior_garnishments', label: 'Prior Garnishments (yes/no/details)', required: false },
  { key: 'prior_levies', label: 'Prior Levies (yes/no/details)', required: false },
  { key: 'child_support_obligations', label: 'Child Support Obligations (amount/frequency)', required: false },
  { key: 'prior_enforcement_attempts', label: 'Prior Enforcement Attempts (details)', required: false },
  { key: 'has_paid_before', label: 'Has Debtor Paid Before (yes/no/partial)', required: false },
  { key: 'debtor_hostility_level', label: 'Debtor Hostility Level (cooperative/evasive/hostile)', required: false },
  { key: 'threatened_bankruptcy', label: 'Has Debtor Threatened Bankruptcy (yes/no)', required: false },
  { key: 'recently_moved', label: 'Has Debtor Recently Moved (yes/no)', required: false },
];

// ============================================================================
// SECTION L - BEHAVIOR / LIFESTYLE INFO
// ============================================================================
const LIFESTYLE_FIELDS = [
  { key: 'known_hobbies', label: 'Known Hobbies', required: false },
  { key: 'known_routine_locations', label: 'Known Routine Locations', required: false },
  { key: 'favorite_businesses_or_bars', label: 'Favorite Businesses/Bars/Restaurants', required: false },
  { key: 'gym_membership', label: 'Gym Membership', required: false },
  { key: 'church_or_organizations', label: 'Church or Organizations', required: false },
];

// ============================================================================
// SECTION M - ATTACHMENTS
// ============================================================================
const ATTACHMENTS_FIELDS = [
  { key: 'attachments_folder_name', label: 'Attachments Folder Name (for ZIP mapping)', required: false },
];

// ============================================================================
// SECTION N - PARTNER PROGRAM FIELDS
// ============================================================================
const PARTNER_FIELDS = [
  { key: 'partner_client_id', label: 'Partner Client ID', required: false },
  { key: 'batch_submission_id', label: 'Batch Submission ID', required: false },
];

// ============================================================================
// SECTION O - PRE-SCREENING / INTERNAL USE
// ============================================================================
const SCREENING_FIELDS = [
  { key: 'has_original_judgment_copy', label: 'Has Original Judgment Copy (yes/no)', required: false },
  { key: 'previously_assigned', label: 'Previously Assigned to Agency (yes/no)', required: false },
  { key: 'is_default_judgment', label: 'Is Default Judgment (yes/no)', required: false },
  { key: 'has_received_payments', label: 'Has Received Payments (yes/no)', required: false },
  { key: 'payments_received_amount', label: 'Payments Received Amount', required: false },
  { key: 'is_military', label: 'Is Military Service Member (yes/no)', required: false },
  { key: 'military_branch', label: 'Military Branch', required: false },
  { key: 'debtor_moved_out_of_country', label: 'Debtor Moved Out of Country (yes/no)', required: false },
  { key: 'written_interest_clause', label: 'Written Interest Clause Text', required: false },
  { key: 'address_last_verified_date', label: 'Address Last Verified Date', required: false },
  { key: 'employment_last_verified_date', label: 'Employment Last Verified Date', required: false },
  { key: 'info_source', label: 'Info Source (personal_knowledge/court_records/skip_trace/social_media/other)', required: false },
  { key: 'ai_notes', label: 'AI Notes (Internal)', required: false },
  { key: 'manual_review_required', label: 'Manual Review Required (yes/no)', required: false },
  { key: 'screening_notes', label: 'Screening Notes', required: false },
];

// ============================================================================
// COMBINED EXPORTS
// ============================================================================
export const CSV_TEMPLATE_COLUMNS = {
  case: CASE_LEVEL_FIELDS,
  identity: DEBTOR_IDENTITY_FIELDS,
  contact: DEBTOR_CONTACT_FIELDS,
  address: ADDRESS_FIELDS,
  employment: EMPLOYMENT_FIELDS,
  business: BUSINESS_FIELDS,
  vehicles: VEHICLE_FIELDS,
  relationships: RELATIONSHIP_FIELDS,
  financial: FINANCIAL_FIELDS,
  socialMedia: SOCIAL_MEDIA_FIELDS,
  legalHistory: LEGAL_HISTORY_FIELDS,
  lifestyle: LIFESTYLE_FIELDS,
  attachments: ATTACHMENTS_FIELDS,
  partner: PARTNER_FIELDS,
  screening: SCREENING_FIELDS,
};

// All columns combined in recommended order
export const ALL_CSV_COLUMNS = [
  ...CASE_LEVEL_FIELDS,
  ...DEBTOR_IDENTITY_FIELDS,
  ...DEBTOR_CONTACT_FIELDS,
  ...ADDRESS_FIELDS,
  ...EMPLOYMENT_FIELDS,
  ...BUSINESS_FIELDS,
  ...VEHICLE_FIELDS,
  ...RELATIONSHIP_FIELDS,
  ...FINANCIAL_FIELDS,
  ...SOCIAL_MEDIA_FIELDS,
  ...LEGAL_HISTORY_FIELDS,
  ...LIFESTYLE_FIELDS,
  ...ATTACHMENTS_FIELDS,
  ...PARTNER_FIELDS,
  ...SCREENING_FIELDS,
];

// Required fields only
export const REQUIRED_COLUMNS = ALL_CSV_COLUMNS.filter(col => col.required);

/**
 * Generate CSV template content with headers
 */
export function generateCSVTemplate(includeOptional: boolean = true): string {
  const columns = includeOptional ? ALL_CSV_COLUMNS : REQUIRED_COLUMNS;
  const headers = columns.map(col => col.label);
  
  // Add example row
  const exampleRow = columns.map(col => {
    switch (col.key) {
      case 'case_reference_id': return 'CASE-001';
      case 'judgment_amount': return '15000.00';
      case 'judgment_date': return '03/15/2023';
      case 'court_name': return 'Cook County Circuit Court';
      case 'court_type': return 'Circuit';
      case 'court_case_number': return '2023-CV-12345';
      case 'judgment_state': return 'IL';
      case 'judgment_county': return 'Cook';
      case 'original_creditor_name': return 'ABC Services LLC';
      case 'debtor_first_name': return 'John';
      case 'debtor_middle_name': return 'Michael';
      case 'debtor_last_name': return 'Smith';
      case 'debtor_suffix': return 'Jr';
      case 'debtor_alias_1': return 'Johnny Smith';
      case 'debtor_dob': return '01/15/1980';
      case 'debtor_ssn_last4': return '1234';
      case 'debtor_phone_1': return '312-555-1234';
      case 'debtor_email_1': return 'jsmith@email.com';
      case 'current_address': return '123 Main Street';
      case 'current_address_city': return 'Chicago';
      case 'current_address_state': return 'IL';
      case 'current_address_zip': return '60601';
      case 'current_address_county': return 'Cook';
      case 'current_address_is_owned_or_rented': return 'rent';
      case 'current_employer_name': return 'Tech Corp Inc';
      case 'is_business_debtor': return 'no';
      case 'vehicle_make': return 'Honda';
      case 'vehicle_model': return 'Accord';
      case 'vehicle_year': return '2019';
      case 'vehicle_color': return 'Blue';
      case 'vehicle_license_plate': return 'ABC1234';
      case 'debtor_marital_status': return 'married';
      case 'spouse_name': return 'Jane Smith';
      case 'known_bank_names': return 'Chase Bank';
      case 'facebook_username_or_url': return 'facebook.com/johnsmith';
      case 'attachments_folder_name': return 'john_smith_001';
      default: return '';
    }
  });

  return [
    headers.join(','),
    exampleRow.join(','),
  ].join('\n');
}

/**
 * Generate full template with comprehensive client instructions
 */
export function generateCSVTemplateWithInstructions(): string {
  const template = generateCSVTemplate(true);
  
  const instructions = `# ================================================================================
# BULK CASE SUBMISSION TEMPLATE - Judgment Recovery Services
# ================================================================================
# 
# Thank you for submitting your judgments for enforcement.
# To ensure our system and AI properly analyze each debtor, please prepare your files as follows:
#
# ================================================================================
# STEP 1: FILL OUT THIS EXCEL/CSV FILE
# ================================================================================
# 
# This template contains ${ALL_CSV_COLUMNS.length} fields organized into 15 categories.
# Fields marked with * are REQUIRED. All other fields are optional but helpful.
# 
# REQUIRED FIELDS:
# - Judgment Amount, Judgment Date, Judgment State
# - Debtor First Name, Debtor Last Name
# - Current Address, City, State, ZIP
# - Is Business Debtor (yes/no)
#
# The MORE information you provide, the MORE accurate and faster our results will be.
#
# ================================================================================
# STEP 2: CREATE ATTACHMENTS ZIP FILE (Optional but Recommended)
# ================================================================================
#
# If you have photos, documents, or screenshots, create a ZIP file with this structure:
#
#   uploaded_attachments.zip
#   ├── john_smith_001/
#   │   ├── debtor_photo.jpg
#   │   ├── drivers_license.png
#   │   ├── vehicle_photo.jpg
#   │   ├── facebook_screenshot.png
#   │   └── judgment_copy.pdf
#   ├── jane_doe_002/
#   │   ├── property_photo.jpg
#   │   └── summons.pdf
#   └── michael_jones_003/
#       └── contract.pdf
#
# IMPORTANT: Folder names MUST match the "Attachments Folder Name" column in this file.
#
# Accepted file types: .jpg, .png, .pdf, .docx, .xlsx, .mp3, .mp4, .txt
#
# ================================================================================
# STEP 3: UPLOAD BOTH FILES
# ================================================================================
#
# Upload:
# ✓ This completed CSV/Excel file
# ✓ Your ZIP file containing all evidence folders (optional)
#
# Our system will automatically:
# - Validate your data
# - Match attachments to the correct debtor
# - Flag missing or inconsistent information
# - Begin AI analysis immediately
# - Generate a full debtor intelligence profile for each case
#
# ================================================================================
# DATA FORMAT RULES
# ================================================================================
#
# DATES: Use MM/DD/YYYY format (e.g., 03/15/2023)
# STATES: Use 2-letter codes (e.g., IL, IN, MI, WI, MN)
# AMOUNTS: Numbers only, no $ symbol (e.g., 15000.00)
# YES/NO FIELDS: Use "yes" or "no"
# MULTIPLE VALUES: Separate with semicolons (e.g., "Alias 1; Alias 2")
#
# ================================================================================
# TIPS FOR BEST RESULTS
# ================================================================================
#
# - Photos from phones are OK
# - Screenshots from social media are EXTREMELY helpful
# - Include ANYTHING that helps identify or locate the debtor
# - If you're unsure whether something is useful, include it anyway
# - Our AI will determine relevance automatically
#
# ================================================================================
# BATCH SIZE RECOMMENDATIONS
# ================================================================================
#
# - Small batches (1-50 cases): Upload directly
# - Medium batches (50-250 cases): Upload in single batch
# - Large batches (250-500 cases): Split into multiple uploads
# - Very large batches (500+ cases): Contact us for partner API access
#
# ================================================================================
# DELETE THESE INSTRUCTIONS BEFORE UPLOADING (all lines starting with #)
# ================================================================================
#
`;

  return instructions + template;
}

/**
 * Parse a CSV row into case data
 */
export interface ParsedCaseRow {
  rowNumber: number;
  data: Record<string, string>;
  errors: string[];
  warnings: string[];
  isValid: boolean;
}

export function parseCSVRow(row: string[], headers: string[], rowNumber: number): ParsedCaseRow {
  const data: Record<string, string> = {};
  const errors: string[] = [];
  const warnings: string[] = [];

  // Map CSV values to column keys
  headers.forEach((header, index) => {
    // Clean the header (remove asterisks and trim)
    const cleanHeader = header.replace(/\s*\*\s*$/, '').trim();
    const column = ALL_CSV_COLUMNS.find(col => 
      col.label.replace(/\s*\*\s*$/, '').trim() === cleanHeader || 
      col.key === cleanHeader ||
      col.label === header
    );
    if (column) {
      data[column.key] = row[index]?.trim() || '';
    }
  });

  // Validate required fields
  REQUIRED_COLUMNS.forEach(col => {
    if (!data[col.key]) {
      errors.push(`Missing required field: ${col.label.replace(' *', '')}`);
    }
  });

  // Validate date formats
  ['debtor_dob', 'judgment_date', 'address_last_verified_date', 'employment_last_verified_date'].forEach(field => {
    if (data[field] && !isValidDateFormat(data[field])) {
      errors.push(`Invalid date format for ${field}: ${data[field]}. Use MM/DD/YYYY`);
    }
  });

  // Validate state codes
  ['current_address_state', 'judgment_state', 'debtor_dl_state', 'business_state',
   'prior_address_1_state', 'prior_address_2_state', 'prior_address_3_state',
   'current_employer_state'].forEach(field => {
    if (data[field] && !isValidStateCode(data[field])) {
      warnings.push(`Invalid state code for ${field}: ${data[field]}`);
    }
  });

  // Validate judgment amount
  if (data.judgment_amount) {
    const amount = parseFloat(data.judgment_amount.replace(/[$,]/g, ''));
    if (isNaN(amount) || amount <= 0) {
      errors.push(`Invalid judgment amount: ${data.judgment_amount}`);
    }
  }

  // Validate is_business_debtor
  if (data.is_business_debtor && !['yes', 'no'].includes(data.is_business_debtor.toLowerCase())) {
    errors.push(`Invalid is_business_debtor value: ${data.is_business_debtor}. Use 'yes' or 'no'`);
  }

  // Validate yes/no fields
  ['is_gig_worker', 'has_original_judgment_copy', 'previously_assigned', 'is_default_judgment',
   'has_received_payments', 'is_military', 'debtor_moved_out_of_country', 'manual_review_required'].forEach(field => {
    if (data[field] && !['yes', 'no', ''].includes(data[field].toLowerCase())) {
      warnings.push(`Field ${field} should be 'yes' or 'no', got: ${data[field]}`);
    }
  });

  return {
    rowNumber,
    data,
    errors,
    warnings,
    isValid: errors.length === 0,
  };
}

function isValidDateFormat(date: string): boolean {
  // Accept MM/DD/YYYY or YYYY-MM-DD
  const regex1 = /^\d{2}\/\d{2}\/\d{4}$/;
  const regex2 = /^\d{4}-\d{2}-\d{2}$/;
  return regex1.test(date) || regex2.test(date);
}

function isValidStateCode(code: string): boolean {
  const states = ['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY','DC'];
  return states.includes(code.toUpperCase());
}

/**
 * Convert parsed date to ISO format
 */
export function convertDateToISO(date: string): string {
  if (!date) return '';
  
  // Handle MM/DD/YYYY
  const match = date.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (match) {
    return `${match[3]}-${match[1]}-${match[2]}`;
  }
  
  // Already ISO format
  return date;
}

/**
 * Map parsed CSV row to case submission data
 * Maps all 90+ fields to the database schema
 * Updated to use new database columns: employer_name, vehicle_make/model/year/vin, 
 * debtor_gender, past_employers, known_divorces, known_court_cases, prior_garnishments, prior_levies
 */
export function mapCSVRowToCaseData(row: ParsedCaseRow): any {
  const d = row.data;
  
  // Combine aliases into array
  const aliases = [d.debtor_alias_1, d.debtor_alias_2, d.debtor_alias_3]
    .filter(a => a && a.trim())
    .map(a => a.trim());
  
  // Combine bank info for display
  const bankNames = [d.known_bank_names, d.direct_deposit_bank, d.bounced_check_bank]
    .filter(b => b && b.trim())
    .join('; ');

  // Build past employers array
  const pastEmployers = [d.past_employer_1, d.past_employer_2]
    .filter(e => e && e.trim())
    .map(e => ({ name: e.trim(), is_current: false }));

  return {
    // Case Reference (metadata, not stored in DB)
    _case_reference_id: d.case_reference_id,
    
    // Judgment
    original_judgment_amount: parseFloat(d.judgment_amount?.replace(/[$,]/g, '') || '0'),
    judgment_date: convertDateToISO(d.judgment_date),
    court_name: d.court_name || null,
    court_case_number: d.court_case_number || null,
    judgment_state: d.judgment_state?.toUpperCase() || null,
    judgment_county: d.judgment_county || null,
    written_interest_clause_text: d.written_interest_clause || null,
    notes: d.client_notes || null,
    
    // Debtor Identity
    debtor_first_name: d.debtor_first_name || null,
    debtor_middle_name: d.debtor_middle_name || null,
    debtor_last_name: d.debtor_last_name || null,
    debtor_name_suffix: d.debtor_suffix || null,
    debtor_aliases: aliases.length > 0 ? aliases : null,
    debtor_dob: convertDateToISO(d.debtor_dob) || null,
    debtor_age_or_status: d.debtor_age || null,
    debtor_gender: d.debtor_gender || null,  // NEW: maps to debtor_gender column
    debtor_ssn_last4: d.debtor_ssn_last4 || null,
    debtor_ssn_full: d.debtor_ssn_full || null,
    debtor_dl_number: d.debtor_dl_number || null,
    debtor_dl_state: d.debtor_dl_state?.toUpperCase() || null,
    
    // Contact
    debtor_phone: d.debtor_phone_1 || d.debtor_phone_2 || null,
    debtor_email: d.debtor_email_1 || d.debtor_email_2 || null,
    
    // Address - Current
    debtor_address_line1: d.current_address || null,
    debtor_city: d.current_address_city || null,
    debtor_state: d.current_address_state?.toUpperCase() || null,
    debtor_zip_code: d.current_address_zip || null,
    debtor_county: d.current_address_county || null,
    
    // Address ownership history
    address_ownership_history: d.current_address_is_owned_or_rented ? [{
      address: d.current_address || '',
      status: d.current_address_is_owned_or_rented.toLowerCase().includes('own') ? 'owned' 
            : d.current_address_is_owned_or_rented.toLowerCase().includes('rent') ? 'rented' 
            : 'unknown',
    }] : null,
    
    // Address - Historical (stored as JSON)
    previous_addresses: buildPreviousAddresses(d),
    
    // Employment - NEW: employer_name column instead of current_employer
    employer_name: d.current_employer_name || null,
    employer_address: buildEmployerAddress(d),
    employer_phone: d.current_employer_phone || null,
    debtor_industry: d.known_industry || null,  // Maps known_industry to debtor_industry
    is_gig_worker: d.is_gig_worker?.toLowerCase() === 'yes' ? true : null,
    past_employers: pastEmployers.length > 0 ? pastEmployers : null,  // NEW: maps to past_employers JSONB column
    
    // Business
    judgment_against_business: d.is_business_debtor?.toLowerCase() === 'yes' ? true : null,
    debtor_owns_business: d.is_business_debtor?.toLowerCase() === 'yes' ? true : null,
    debtor_business_name: d.business_name || null,
    debtor_business_ein: d.business_fein || null,
    debtor_business_type: d.business_type || null,
    debtor_business_address: d.business_address || null,
    debtor_business_city: d.business_city || null,
    debtor_business_state: d.business_state?.toUpperCase() || null,
    debtor_business_zip: d.business_zip || null,
    debtor_business_website: d.business_website || null,
    debtor_business_phone: d.business_phone || null,
    debtor_registered_agent_name: d.registered_agent_name || null,
    debtor_registered_agent_address: d.registered_agent_address || null,
    
    // Vehicle - NEW: individual columns instead of just description
    vehicle_make: d.vehicle_make || null,
    vehicle_model: d.vehicle_model || null,
    vehicle_year: d.vehicle_year || null,
    vehicle_color: d.vehicle_color || null,
    vehicle_license_plate: d.vehicle_license_plate || null,
    vehicle_vin: d.vehicle_vin_number || null,  // NEW: maps to vehicle_vin column
    vehicle_description: buildVehicleDescription(d),  // Also build combined description for backward compat
    commercial_vehicles: d.known_business_vehicles || null,
    
    // Relationships
    debtor_marital_status: d.debtor_marital_status || null,
    debtor_spouse_name: d.spouse_name || null,
    debtor_ex_spouse_name: d.ex_spouse_name || null,
    debtor_parents_names: d.parent_names || null,
    debtor_adult_children: d.children_names || null,
    debtor_roommates: d.roommate_names || null,
    debtor_known_associates: [d.known_associates, d.known_business_partners]
      .filter(s => s && s.trim())
      .join('; ') || null,
    
    // Financial
    known_bank_name: bankNames || null,
    direct_deposit_bank: d.direct_deposit_bank || null,
    bounced_check_bank: d.bounced_check_bank || null,
    payment_app_usernames: d.payment_app_usernames || null,
    
    // Social Media
    debtor_facebook_url: d.facebook_username_or_url || null,
    debtor_instagram_handle: d.instagram_username_or_url || null,
    debtor_linkedin_url: d.linkedin_url || null,
    debtor_other_social: [d.tiktok_username_or_url, d.twitter_username_or_url, d.youtube_channel_url, d.other_social_media_links]
      .filter(s => s && s.trim())
      .join('; ') || null,
    
    // Legal History - NEW: individual columns
    has_bankruptcy_filing: (d.known_bankruptcy_info || d.bankruptcy_chapter) ? true : null,
    bankruptcy_chapter: d.bankruptcy_chapter || null,
    known_divorces: d.known_divorces || null,  // NEW: maps to known_divorces column
    known_court_cases: d.known_court_cases || null,  // NEW: maps to known_court_cases column
    prior_garnishments: d.prior_garnishments || null,  // NEW: maps to prior_garnishments column
    prior_levies: d.prior_levies || null,  // NEW: maps to prior_levies column
    
    // Lifestyle/Behavioral
    known_hobbies: d.known_hobbies || null,
    favorite_locations: [d.known_routine_locations, d.favorite_businesses_or_bars]
      .filter(s => s && s.trim())
      .join('; ') || null,
    gym_memberships: d.gym_membership || null,
    organizations_churches: d.church_or_organizations || null,
    
    // Screening
    has_original_judgment_copy: d.has_original_judgment_copy?.toLowerCase() === 'yes' ? true : null,
    previously_assigned: d.previously_assigned?.toLowerCase() === 'yes' ? true : null,
    is_default_judgment: d.is_default_judgment?.toLowerCase() === 'yes' ? true : null,
    has_received_payments: d.has_received_payments?.toLowerCase() === 'yes' ? true : null,
    payments_received_amount: d.payments_received_amount ? parseFloat(d.payments_received_amount.replace(/[$,]/g, '')) : null,
    is_military_service_member: d.is_military?.toLowerCase() === 'yes' ? true : null,
    military_branch: d.military_branch || null,
    debtor_moved_out_of_country: d.debtor_moved_out_of_country?.toLowerCase() === 'yes' ? true : null,
    
    // Recency metadata
    address_last_verified_date: convertDateToISO(d.address_last_verified_date) || null,
    employment_last_verified_date: convertDateToISO(d.employment_last_verified_date) || null,
    info_source: d.info_source || null,
    
    // Notes
    screening_notes: d.screening_notes || null,
    
    // Attachments (metadata, not stored in DB directly)
    _attachments_folder: d.attachments_folder_name || null,
    
    // Partner fields (metadata)
    _partner_client_id: d.partner_client_id || null,
    _batch_submission_id: d.batch_submission_id || null,
  };
}

/**
 * Helper to build previous addresses JSON array
 */
function buildPreviousAddresses(d: Record<string, string>): any[] | undefined {
  const addresses = [];
  
  if (d.prior_address_1) {
    addresses.push({
      address: d.prior_address_1,
      city: d.prior_address_1_city,
      state: d.prior_address_1_state?.toUpperCase(),
      zip: d.prior_address_1_zip,
    });
  }
  
  if (d.prior_address_2) {
    addresses.push({
      address: d.prior_address_2,
      city: d.prior_address_2_city,
      state: d.prior_address_2_state?.toUpperCase(),
      zip: d.prior_address_2_zip,
    });
  }
  
  if (d.prior_address_3) {
    addresses.push({
      address: d.prior_address_3,
      city: d.prior_address_3_city,
      state: d.prior_address_3_state?.toUpperCase(),
      zip: d.prior_address_3_zip,
    });
  }
  
  return addresses.length > 0 ? addresses : undefined;
}

/**
 * Helper to build employer full address
 */
function buildEmployerAddress(d: Record<string, string>): string | undefined {
  const parts = [
    d.current_employer_address,
    d.current_employer_city,
    d.current_employer_state?.toUpperCase(),
    d.current_employer_zip,
  ].filter(p => p && p.trim());
  
  return parts.length > 0 ? parts.join(', ') : undefined;
}

/**
 * Helper to build vehicle description
 */
function buildVehicleDescription(d: Record<string, string>): string | undefined {
  const parts = [d.vehicle_year, d.vehicle_make, d.vehicle_model, d.vehicle_color]
    .filter(p => p && p.trim());
  
  if (parts.length === 0) return undefined;
  
  let desc = parts.join(' ');
  if (d.vehicle_vin_number) {
    desc += ` (VIN: ${d.vehicle_vin_number})`;
  }
  
  return desc;
}

/**
 * Get column count for display
 */
export function getTemplateStats() {
  return {
    total: ALL_CSV_COLUMNS.length,
    required: REQUIRED_COLUMNS.length,
    optional: ALL_CSV_COLUMNS.length - REQUIRED_COLUMNS.length,
    categories: Object.keys(CSV_TEMPLATE_COLUMNS).length,
  };
}
