/**
 * Tracers/Skip-Trace Integration Types
 * Based on ChatGPT-provided specifications for comprehensive debtor intelligence
 */

// ============================================
// TRACE RUN TYPES
// ============================================

export type TraceProvider = 'TRACERS' | 'TLO' | 'ACCURINT' | 'WORKNUMBER';

export type TraceSearchType = 
  | 'FULL_PROFILE' 
  | 'EMPLOYMENT_ONLY' 
  | 'ADDRESS_ONLY' 
  | 'PHONE_ONLY'
  | 'ASSET_SEARCH'
  | 'CRIMINAL_BACKGROUND'
  | 'CIVIL_RECORDS';

export type TraceStatus = 'PENDING' | 'SUCCESS' | 'PARTIAL' | 'FAILED';

export interface TraceRun {
  id: string;
  case_id: string;
  debtor_master_id?: string;
  candidate_id?: string;
  provider: TraceProvider;
  search_type: TraceSearchType;
  requested_at: string;
  completed_at?: string;
  status: TraceStatus;
  cost_cents: number;
  search_params?: Record<string, unknown>;
  raw_payload?: Record<string, unknown>;
  error_message?: string;
  leads_created_count: number;
  created_at: string;
  updated_at: string;
}

// ============================================
// LEAD DATA TYPES - Specific JSONB structures
// ============================================

export interface PhoneLeadData {
  phone_number: string;
  phone_type: 'MOBILE' | 'LANDLINE' | 'VOIP' | 'UNKNOWN';
  carrier?: string;
  is_connected: boolean;
  is_current: boolean;
  first_seen?: string;
  last_seen?: string;
  line_type?: string;
  prepaid?: boolean;
  do_not_call?: boolean;
}

export interface EmailLeadData {
  email_address: string;
  is_valid: boolean;
  is_current: boolean;
  first_seen?: string;
  last_seen?: string;
  breach_count?: number;
  breach_sources?: string[];
  domain?: string;
  email_type?: 'PERSONAL' | 'WORK' | 'DISPOSABLE' | 'UNKNOWN';
}

export interface AddressLeadData {
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  zip_code: string;
  county?: string;
  address_type: 'RESIDENTIAL' | 'COMMERCIAL' | 'PO_BOX' | 'UNKNOWN';
  ownership_status?: 'OWNS' | 'RENTS' | 'UNKNOWN';
  is_current: boolean;
  first_seen?: string;
  last_seen?: string;
  move_in_date?: string;
  move_out_date?: string;
  co_habitants?: string[];
  landlord_name?: string;
  landlord_phone?: string;
}

export interface EmploymentLeadData {
  employer_name: string;
  employer_address?: string;
  employer_city?: string;
  employer_state?: string;
  employer_zip?: string;
  employer_phone?: string;
  employer_fax?: string;
  employer_website?: string;
  employer_ein?: string;
  job_title?: string;
  department?: string;
  income?: string;
  income_frequency?: 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY' | 'ANNUAL';
  income_verified?: boolean;
  start_date?: string;
  end_date?: string;
  is_current: boolean;
  employment_type?: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'GIG' | 'UNKNOWN';
  supervisor_name?: string;
  supervisor_phone?: string;
  work_schedule?: string;
  payroll_frequency?: string;
}

export interface PropertyLeadData {
  property_address: string;
  property_city: string;
  property_state: string;
  property_zip?: string;
  property_county?: string;
  apn?: string;
  property_type?: 'SINGLE_FAMILY' | 'CONDO' | 'TOWNHOUSE' | 'MULTI_FAMILY' | 'COMMERCIAL' | 'LAND' | 'OTHER';
  ownership_type?: 'SOLE' | 'JOINT' | 'TRUST' | 'LLC' | 'UNKNOWN';
  co_owners?: string[];
  purchase_date?: string;
  purchase_price?: number;
  assessed_value?: number;
  market_value?: number;
  mortgage_amount?: number;
  mortgage_lender?: string;
  equity_estimate?: number;
  tax_amount?: number;
  is_primary_residence?: boolean;
  is_homestead?: boolean;
  lot_size?: string;
  square_feet?: number;
  year_built?: number;
  bedrooms?: number;
  bathrooms?: number;
}

export interface VehicleLeadData {
  vin?: string;
  make: string;
  model: string;
  year?: string;
  color?: string;
  license_plate?: string;
  license_state?: string;
  title_state?: string;
  registration_date?: string;
  registration_expiry?: string;
  ownership_type?: 'OWNED' | 'LEASED' | 'FINANCED' | 'UNKNOWN';
  lienholder?: string;
  lienholder_address?: string;
  estimated_value?: number;
  mileage?: number;
  vehicle_type?: 'CAR' | 'TRUCK' | 'SUV' | 'MOTORCYCLE' | 'RV' | 'BOAT' | 'OTHER';
  is_commercial?: boolean;
}

export interface BankingLeadData {
  bank_name: string;
  bank_address?: string;
  bank_city?: string;
  bank_state?: string;
  bank_zip?: string;
  bank_phone?: string;
  bank_routing?: string;
  account_type?: 'CHECKING' | 'SAVINGS' | 'INVESTMENT' | 'UNKNOWN';
  relationship: 'CONFIRMED' | 'LIKELY' | 'POSSIBLE' | 'HISTORICAL';
  likelihood: 'HIGH' | 'MEDIUM' | 'LOW';
  first_seen?: string;
  last_seen?: string;
  source_type?: 'DIRECT_DEPOSIT' | 'ACH' | 'CHECK' | 'STATEMENT' | 'INFERRED';
  is_current: boolean;
}

export interface CivilLeadData {
  case_number: string;
  court_name: string;
  court_type: 'DISTRICT' | 'CIRCUIT' | 'SUPERIOR' | 'MUNICIPAL' | 'SMALL_CLAIMS' | 'FEDERAL' | 'OTHER';
  court_state: string;
  court_county?: string;
  case_type: 'JUDGMENT' | 'EVICTION' | 'FORECLOSURE' | 'DIVORCE' | 'BANKRUPTCY' | 'COLLECTION' | 'OTHER';
  filing_date?: string;
  disposition_date?: string;
  disposition?: string;
  case_status?: 'OPEN' | 'CLOSED' | 'DISMISSED' | 'SETTLED' | 'UNKNOWN';
  role: 'DEFENDANT' | 'PLAINTIFF' | 'RESPONDENT' | 'PETITIONER' | 'DEBTOR' | 'CREDITOR';
  opposing_party?: string;
  amount?: number;
  attorney?: string;
  is_judgment_match?: boolean; // For identity confirmation
  judgment_match_score?: number;
}

export interface CriminalLeadData {
  case_number?: string;
  court_name?: string;
  court_state: string;
  court_county?: string;
  offense: string;
  offense_date?: string;
  offense_level: 'FELONY' | 'MISDEMEANOR' | 'INFRACTION' | 'UNKNOWN';
  offense_class?: string;
  disposition?: string;
  disposition_date?: string;
  sentence?: string;
  incarceration_facility?: string;
  release_date?: string;
  probation_end_date?: string;
  arrest_date?: string;
  arresting_agency?: string;
}

export interface BankruptcyLeadData {
  case_number: string;
  court_name: string;
  court_state: string;
  chapter: '7' | '11' | '13' | 'UNKNOWN';
  filing_date: string;
  disposition?: 'DISCHARGED' | 'DISMISSED' | 'CONVERTED' | 'OPEN' | 'UNKNOWN';
  disposition_date?: string;
  trustee_name?: string;
  trustee_phone?: string;
  attorney_name?: string;
  total_debt?: number;
  total_assets?: number;
  is_active: boolean;
}

export interface DeathLeadData {
  is_deceased: boolean;
  death_date?: string;
  death_state?: string;
  death_city?: string;
  ssn_matches: boolean;
  source?: string;
  verification_date?: string;
  obituary_url?: string;
}

export interface MarriageLeadData {
  event_type: 'MARRIAGE' | 'DIVORCE';
  spouse_name: string;
  event_date?: string;
  event_state: string;
  event_county?: string;
  certificate_number?: string;
  is_current: boolean;
}

export interface AssociateLeadData {
  associate_name: string;
  relationship: 'SPOUSE' | 'EX_SPOUSE' | 'PARENT' | 'CHILD' | 'SIBLING' | 'RELATIVE' | 'ROOMMATE' | 'BUSINESS_PARTNER' | 'ASSOCIATE' | 'UNKNOWN';
  shared_addresses?: string[];
  shared_phones?: string[];
  first_seen?: string;
  last_seen?: string;
  is_current: boolean;
  age?: number;
  ssn_last4?: string;
}

export interface LicenseLeadData {
  license_type: 'DRIVERS' | 'PROFESSIONAL' | 'BUSINESS' | 'HUNTING' | 'FISHING' | 'OTHER';
  license_number?: string;
  license_state: string;
  license_name?: string;
  issue_date?: string;
  expiry_date?: string;
  status: 'ACTIVE' | 'EXPIRED' | 'SUSPENDED' | 'REVOKED' | 'UNKNOWN';
  issuing_authority?: string;
  profession?: string;
}

export interface SocialMediaLeadData {
  platform: 'FACEBOOK' | 'LINKEDIN' | 'INSTAGRAM' | 'TWITTER' | 'TIKTOK' | 'OTHER';
  username?: string;
  profile_url?: string;
  display_name?: string;
  bio?: string;
  location?: string;
  employer_listed?: string;
  is_verified: boolean;
  last_activity?: string;
  follower_count?: number;
}

export interface BusinessLeadData {
  business_name: string;
  business_type?: 'LLC' | 'CORPORATION' | 'PARTNERSHIP' | 'SOLE_PROP' | 'NONPROFIT' | 'OTHER';
  role: 'OWNER' | 'OFFICER' | 'DIRECTOR' | 'AGENT' | 'MEMBER' | 'PARTNER' | 'UNKNOWN';
  title?: string;
  ein?: string;
  sos_number?: string;
  sos_state?: string;
  registration_date?: string;
  status?: 'ACTIVE' | 'INACTIVE' | 'DISSOLVED' | 'SUSPENDED' | 'UNKNOWN';
  business_address?: string;
  business_city?: string;
  business_state?: string;
  business_zip?: string;
  business_phone?: string;
  ucc_filings?: number;
  annual_revenue?: string;
  employee_count?: string;
}

// ============================================
// UNION TYPE FOR ALL LEAD DATA
// ============================================

export type DebtorIntelligenceLeadData = 
  | PhoneLeadData
  | EmailLeadData
  | AddressLeadData
  | EmploymentLeadData
  | PropertyLeadData
  | VehicleLeadData
  | BankingLeadData
  | CivilLeadData
  | CriminalLeadData
  | BankruptcyLeadData
  | DeathLeadData
  | MarriageLeadData
  | AssociateLeadData
  | LicenseLeadData
  | SocialMediaLeadData
  | BusinessLeadData;

// ============================================
// LEAD TYPE ENUM (matches database)
// ============================================

export type LeadType = 
  | 'employment'
  | 'address'
  | 'property'
  | 'vehicle'
  | 'bank'
  | 'social'
  | 'legal'
  | 'relationship'
  | 'business'
  | 'identity'
  | 'phone'
  | 'email'
  | 'civil'
  | 'criminal'
  | 'death'
  | 'utility'
  | 'marriage'
  | 'license'
  | 'banking';

// ============================================
// TRACERS API REQUEST/RESPONSE TYPES
// ============================================

/**
 * Request to trigger Tracers API search via edge function
 * Per ChatGPT specification
 */
export interface TracersAPISearchRequest {
  caseId: string;
  debtorMasterId?: string;
  candidateId?: string;
  searchType: TraceSearchType;
  // Debtor identification
  firstName: string;
  lastName: string;
  middleName?: string;
  ssn?: string;
  ssnLast4?: string;
  dob?: string;
  // Last known address
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  // Contact info
  phone?: string;
  email?: string;
}

/**
 * Response from run-tracers-search edge function
 */
export interface TracersAPISearchResponse {
  success: boolean;
  traceRunId?: string;
  leadsCreated?: number;
  costCents?: number;
  reportId?: string;
  status?: string;
  mode?: 'sandbox' | 'production';
  message?: string;
  error?: string;
  code?: string;
  details?: string;
}

/**
 * Tracers configuration stored in API settings
 */
export interface TracersAPIConfig {
  enabled: boolean;
  baseUrl: string;
  clientId: string;
  apiKey: string;
  environment: 'sandbox' | 'production';
}

/**
 * Internal Tracers API request payload (sent to their API)
 */
export interface TracersSearchRequest {
  first_name: string;
  last_name: string;
  middle_name?: string;
  ssn?: string;
  ssn_last4?: string;
  dob?: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  phone?: string;
  email?: string;
  aliases?: string[];
  search_type: TraceSearchType;
}

export interface TracersSearchResponse {
  report_id: string;
  status: 'SUCCESS' | 'PARTIAL' | 'NO_MATCH' | 'ERROR';
  cost_cents: number;
  person: TracersPersonRecord;
  addresses: TracersAddressRecord[];
  phones: TracersPhoneRecord[];
  emails: TracersEmailRecord[];
  employers: TracersEmployerRecord[];
  properties: TracersPropertyRecord[];
  vehicles: TracersVehicleRecord[];
  banking: TracersBankingRecord[];
  civil_records: TracersCivilRecord[];
  criminal_records: TracersCriminalRecord[];
  bankruptcies: TracersBankruptcyRecord[];
  marriages: TracersMarriageRecord[];
  associates: TracersAssociateRecord[];
  licenses: TracersLicenseRecord[];
  businesses: TracersBusinessRecord[];
  death_record?: TracersDeathRecord;
}

// Raw Tracers record types (before normalization)
export interface TracersPersonRecord {
  first_name: string;
  middle_name?: string;
  last_name: string;
  suffix?: string;
  aliases?: string[];
  ssn?: string;
  dob?: string;
  age?: number;
  gender?: string;
  deceased?: boolean;
}

export interface TracersAddressRecord {
  address1: string;
  address2?: string;
  city: string;
  state: string;
  zip: string;
  county?: string;
  type?: string;
  first_seen?: string;
  last_seen?: string;
  is_current?: boolean;
  ownership?: string;
  co_habitants?: string[];
}

export interface TracersPhoneRecord {
  phone: string;
  type?: string;
  carrier?: string;
  is_connected?: boolean;
  first_seen?: string;
  last_seen?: string;
  is_current?: boolean;
  prepaid?: boolean;
}

export interface TracersEmailRecord {
  email: string;
  is_valid?: boolean;
  first_seen?: string;
  last_seen?: string;
  breach_info?: { count?: number; sources?: string[] };
}

export interface TracersEmployerRecord {
  employer_name: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  phone?: string;
  fax?: string;
  website?: string;
  ein?: string;
  job_title?: string;
  department?: string;
  income?: string;
  income_freq?: string;
  start_date?: string;
  end_date?: string;
  is_current?: boolean;
}

export interface TracersPropertyRecord {
  address: string;
  city: string;
  state: string;
  zip?: string;
  county?: string;
  apn?: string;
  property_type?: string;
  ownership_type?: string;
  co_owners?: string[];
  purchase_date?: string;
  purchase_price?: number;
  assessed_value?: number;
  market_value?: number;
  mortgage?: number;
  lender?: string;
  equity?: number;
  lot_size?: string;
  sq_ft?: number;
  year_built?: number;
  beds?: number;
  baths?: number;
}

export interface TracersVehicleRecord {
  vin?: string;
  make: string;
  model: string;
  year?: string;
  color?: string;
  plate?: string;
  plate_state?: string;
  title_state?: string;
  reg_date?: string;
  reg_expiry?: string;
  ownership?: string;
  lienholder?: string;
  lienholder_address?: string;
  value?: number;
}

export interface TracersBankingRecord {
  bank_name: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  phone?: string;
  routing?: string;
  account_type?: string;
  relationship?: string;
  likelihood?: string;
  first_seen?: string;
  last_seen?: string;
  source?: string;
}

export interface TracersCivilRecord {
  case_number: string;
  court: string;
  court_type?: string;
  state: string;
  county?: string;
  case_type?: string;
  filing_date?: string;
  disposition_date?: string;
  disposition?: string;
  status?: string;
  role?: string;
  opposing_party?: string;
  amount?: number;
  attorney?: string;
}

export interface TracersCriminalRecord {
  case_number?: string;
  court?: string;
  state: string;
  county?: string;
  offense: string;
  offense_date?: string;
  level?: string;
  class?: string;
  disposition?: string;
  disposition_date?: string;
  sentence?: string;
  facility?: string;
  release_date?: string;
  arrest_date?: string;
  agency?: string;
}

export interface TracersBankruptcyRecord {
  case_number: string;
  court: string;
  state: string;
  chapter: string;
  filing_date: string;
  disposition?: string;
  disposition_date?: string;
  trustee?: string;
  trustee_phone?: string;
  attorney?: string;
  debt?: number;
  assets?: number;
}

export interface TracersMarriageRecord {
  type: 'MARRIAGE' | 'DIVORCE';
  spouse_name: string;
  date?: string;
  state: string;
  county?: string;
  certificate?: string;
}

export interface TracersAssociateRecord {
  name: string;
  relationship?: string;
  shared_addresses?: string[];
  shared_phones?: string[];
  first_seen?: string;
  last_seen?: string;
  age?: number;
  ssn_last4?: string;
}

export interface TracersLicenseRecord {
  type: string;
  number?: string;
  state: string;
  name?: string;
  issue_date?: string;
  expiry?: string;
  status?: string;
  authority?: string;
  profession?: string;
}

export interface TracersBusinessRecord {
  name: string;
  type?: string;
  role?: string;
  title?: string;
  ein?: string;
  sos_number?: string;
  sos_state?: string;
  reg_date?: string;
  status?: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  phone?: string;
  ucc_count?: number;
  revenue?: string;
  employees?: string;
}

export interface TracersDeathRecord {
  deceased: boolean;
  date?: string;
  state?: string;
  city?: string;
  ssn_match?: boolean;
  source?: string;
  obituary_url?: string;
}

// ============================================
// FORM INPUT TYPES (for ManualTracersEntryForm)
// ============================================
// ============================================
// SIMPLIFIED FORM TYPES (for manual entry UI)
// ============================================

// Simple form entry types for ManualTracersEntryForm
export interface SimpleAddressFormEntry {
  fullAddress: string;
  city: string;
  state: string;
  zip: string;
  addressType: string;
  isCurrent: boolean;
  dateFirst: string;
  dateLast: string;
}

export interface SimplePhoneFormEntry {
  number: string;
  phoneType: string;
  isCurrent: boolean;
  carrier: string;
}

export interface SimpleEmailFormEntry {
  email: string;
  isCurrent: boolean;
}

export interface SimpleEmployerFormEntry {
  employerName: string;
  jobTitle: string;
  address: string;
  phone: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  salary: string;
  payFrequency: string;
}

export interface SimpleRelativeFormEntry {
  name: string;
  relationship: string;
  address: string;
  phone: string;
}

export interface SimpleVehicleFormEntry {
  year: string;
  make: string;
  model: string;
  color: string;
  vin: string;
  plate: string;
  plateState: string;
}

export interface SimplePropertyFormEntry {
  address: string;
  propertyType: string;
  ownershipStatus: string;
  assessedValue: string;
  marketValue: string;
}

export interface SimpleBankingFormEntry {
  bankName: string;
  accountType: string;
  accountLast4: string;
  routingNumber: string;
  branchAddress: string;
}

export interface SimpleLegalFormEntry {
  caseNumber: string;
  caseType: string;
  courtName: string;
  filingDate: string;
  status: string;
  amount: string;
}

// Simplified TracersFormData for manual entry UI
export interface SimpleTracersFormData {
  searchCost: number;
  searchDate: string;
  searchType: 'comprehensive' | 'address_only' | 'employment_only' | 'asset_search';
  addresses: SimpleAddressFormEntry[];
  phones: SimplePhoneFormEntry[];
  emails: SimpleEmailFormEntry[];
  employers: SimpleEmployerFormEntry[];
  relatives: SimpleRelativeFormEntry[];
  vehicles: SimpleVehicleFormEntry[];
  properties: SimplePropertyFormEntry[];
  banking: SimpleBankingFormEntry[];
  legalRecords: SimpleLegalFormEntry[];
  notes: string;
}

// ============================================
// COMPREHENSIVE FORM TYPES (for API responses)
// ============================================

export interface TracersFormData {
  // Search Metadata
  searchMetadata: {
    provider: TraceProvider;
    reportId: string;
    searchDate: string;
    costDollars: string;
    searchType: TraceSearchType;
  };
  
  // Person Identifiers
  personIdentifiers: {
    firstName: string;
    middleName: string;
    lastName: string;
    suffix: string;
    aliases: string[];
    dob: string;
    ssn: string;
    ssnLast4: string;
    dlNumber: string;
    dlState: string;
    gender: string;
  };
  
  // Multi-entry sections
  addresses: AddressFormEntry[];
  phones: PhoneFormEntry[];
  emails: EmailFormEntry[];
  socialMedia: SocialMediaFormEntry[];
  employers: EmployerFormEntry[];
  businesses: BusinessFormEntry[];
  properties: PropertyFormEntry[];
  vehicles: VehicleFormEntry[];
  banking: BankingFormEntry[];
  criminalRecords: CriminalFormEntry[];
  civilRecords: CivilFormEntry[];
  bankruptcies: BankruptcyFormEntry[];
  marriages: MarriageFormEntry[];
  associates: AssociateFormEntry[];
  licenses: LicenseFormEntry[];
  
  // Death indicator
  deathIndicator: {
    isDeceased: boolean;
    deathDate: string;
    deathState: string;
    ssnMatches: boolean;
    source: string;
  };
  
  // Notes
  additionalNotes: string;
  rawData: string;
}

// Form entry types for multi-entry sections
export interface AddressFormEntry {
  id: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  zipCode: string;
  county: string;
  addressType: string;
  ownershipStatus: string;
  isCurrent: boolean;
  firstSeen: string;
  lastSeen: string;
  moveInDate: string;
  moveOutDate: string;
  coHabitants: string;
  confidence: number;
}

export interface PhoneFormEntry {
  id: string;
  phoneNumber: string;
  phoneType: string;
  carrier: string;
  isConnected: boolean;
  isCurrent: boolean;
  firstSeen: string;
  lastSeen: string;
  confidence: number;
}

export interface EmailFormEntry {
  id: string;
  emailAddress: string;
  isValid: boolean;
  isCurrent: boolean;
  firstSeen: string;
  lastSeen: string;
  breachCount: number;
  confidence: number;
}

export interface SocialMediaFormEntry {
  id: string;
  platform: string;
  username: string;
  profileUrl: string;
  displayName: string;
  location: string;
  employerListed: string;
  isVerified: boolean;
  confidence: number;
}

export interface EmployerFormEntry {
  id: string;
  employerName: string;
  employerAddress: string;
  employerCity: string;
  employerState: string;
  employerZip: string;
  employerPhone: string;
  employerWebsite: string;
  jobTitle: string;
  department: string;
  income: string;
  incomeFrequency: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  employmentType: string;
  confidence: number;
}

export interface BusinessFormEntry {
  id: string;
  businessName: string;
  businessType: string;
  role: string;
  title: string;
  ein: string;
  sosNumber: string;
  sosState: string;
  registrationDate: string;
  status: string;
  businessAddress: string;
  businessCity: string;
  businessState: string;
  businessZip: string;
  businessPhone: string;
  uccFilings: number;
  confidence: number;
}

export interface PropertyFormEntry {
  id: string;
  propertyAddress: string;
  propertyCity: string;
  propertyState: string;
  propertyZip: string;
  propertyCounty: string;
  apn: string;
  propertyType: string;
  ownershipType: string;
  coOwners: string;
  purchaseDate: string;
  purchasePrice: string;
  assessedValue: string;
  marketValue: string;
  mortgageAmount: string;
  mortgageLender: string;
  equityEstimate: string;
  isPrimaryResidence: boolean;
  confidence: number;
}

export interface VehicleFormEntry {
  id: string;
  vin: string;
  make: string;
  model: string;
  year: string;
  color: string;
  licensePlate: string;
  licenseState: string;
  registrationDate: string;
  registrationExpiry: string;
  ownershipType: string;
  lienholder: string;
  estimatedValue: string;
  vehicleType: string;
  isCommercial: boolean;
  confidence: number;
}

export interface BankingFormEntry {
  id: string;
  bankName: string;
  bankAddress: string;
  bankCity: string;
  bankState: string;
  bankZip: string;
  bankPhone: string;
  accountType: string;
  relationship: string;
  likelihood: string;
  firstSeen: string;
  lastSeen: string;
  sourceType: string;
  isCurrent: boolean;
  confidence: number;
}

export interface CriminalFormEntry {
  id: string;
  caseNumber: string;
  courtName: string;
  courtState: string;
  courtCounty: string;
  offense: string;
  offenseDate: string;
  offenseLevel: string;
  disposition: string;
  dispositionDate: string;
  sentence: string;
  releaseDate: string;
  confidence: number;
}

export interface CivilFormEntry {
  id: string;
  caseNumber: string;
  courtName: string;
  courtType: string;
  courtState: string;
  courtCounty: string;
  caseType: string;
  filingDate: string;
  dispositionDate: string;
  disposition: string;
  caseStatus: string;
  role: string;
  opposingParty: string;
  amount: string;
  attorney: string;
  isJudgmentMatch: boolean; // For identity confirmation
  confidence: number;
}

export interface BankruptcyFormEntry {
  id: string;
  caseNumber: string;
  courtName: string;
  courtState: string;
  chapter: string;
  filingDate: string;
  disposition: string;
  dispositionDate: string;
  trusteeName: string;
  attorneyName: string;
  totalDebt: string;
  totalAssets: string;
  isActive: boolean;
  confidence: number;
}

export interface MarriageFormEntry {
  id: string;
  eventType: string;
  spouseName: string;
  eventDate: string;
  eventState: string;
  eventCounty: string;
  certificateNumber: string;
  isCurrent: boolean;
  confidence: number;
}

export interface AssociateFormEntry {
  id: string;
  associateName: string;
  relationship: string;
  sharedAddresses: string;
  sharedPhones: string;
  firstSeen: string;
  lastSeen: string;
  isCurrent: boolean;
  age: string;
  confidence: number;
}

export interface LicenseFormEntry {
  id: string;
  licenseType: string;
  licenseNumber: string;
  licenseState: string;
  licenseName: string;
  issueDate: string;
  expiryDate: string;
  status: string;
  issuingAuthority: string;
  profession: string;
  confidence: number;
}

// ============================================
// DEBTOR LATEST SNAPSHOT (from view)
// ============================================

export interface DebtorLatestSnapshot {
  case_id: string;
  case_number: string;
  debtor_name: string;
  debtor_master_id?: string;
  
  // Best employer
  employer_name?: string;
  employer_address?: string;
  employer_city?: string;
  employer_state?: string;
  employer_zip?: string;
  employer_phone?: string;
  job_title?: string;
  income?: string;
  income_frequency?: string;
  employer_confidence?: number;
  employer_status?: string;
  employer_source?: string;
  
  // Best address
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  county?: string;
  address_type?: string;
  ownership_status?: string;
  address_confidence?: number;
  address_status?: string;
  address_source?: string;
  
  // Best phone
  phone_number?: string;
  phone_type?: string;
  phone_carrier?: string;
  phone_is_connected?: boolean;
  phone_confidence?: number;
  phone_status?: string;
  phone_source?: string;
  
  // Best email
  email_address?: string;
  email_is_valid?: boolean;
  email_confidence?: number;
  email_status?: string;
  email_source?: string;
  
  // Best bank
  bank_name?: string;
  bank_account_type?: string;
  bank_relationship?: string;
  bank_likelihood?: string;
  bank_confidence?: number;
  bank_status?: string;
  bank_source?: string;
  
  // Best property
  property_address?: string;
  property_city?: string;
  property_state?: string;
  property_county?: string;
  property_apn?: string;
  property_value?: number;
  property_equity?: number;
  property_mortgage?: number;
  property_ownership_type?: string;
  property_confidence?: number;
  property_status?: string;
  property_source?: string;
  
  // Contactability score
  contactability_score: number;
}
