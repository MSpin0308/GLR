/**
 * Tracers Lead Insertion Service
 * Based on ChatGPT-provided pseudo-code specifications
 * Maps Tracers API responses to debtor_intelligence_leads table
 */

import { supabase } from "@/integrations/supabase/client";
import type {
  TraceProvider,
  TraceSearchType,
  TracersSearchResponse,
  TracersAddressRecord,
  TracersPhoneRecord,
  TracersEmailRecord,
  TracersEmployerRecord,
  TracersPropertyRecord,
  TracersVehicleRecord,
  TracersBankingRecord,
  TracersCivilRecord,
  TracersCriminalRecord,
  TracersBankruptcyRecord,
  TracersMarriageRecord,
  TracersAssociateRecord,
  TracersLicenseRecord,
  TracersBusinessRecord,
  TracersDeathRecord,
  AddressLeadData,
  PhoneLeadData,
  EmailLeadData,
  EmploymentLeadData,
  PropertyLeadData,
  VehicleLeadData,
  BankingLeadData,
  CivilLeadData,
  CriminalLeadData,
  BankruptcyLeadData,
  MarriageLeadData,
  AssociateLeadData,
  LicenseLeadData,
  BusinessLeadData,
  DeathLeadData,
} from "@/types/tracers_types";
import {
  normalizePhone,
  mapPhoneType,
  normalizeDate,
  normalizeState,
  normalizeZipCode,
  mapCourtType,
  mapCaseRole,
  mapOffenseLevel,
  mapBankruptcyChapter,
  mapRelationship,
  mapPropertyType,
  mapAddressType,
  mapOwnershipStatus,
  mapVehicleType,
  mapEmploymentType,
  mapIncomeFrequency,
  parseCurrency,
  phoneDedupeKey,
  emailDedupeKey,
  addressDedupeKey,
  employerDedupeKey,
} from "./tracersValidation";

// ============================================
// MAIN ENTRY FUNCTION
// ============================================

interface RunTracersParams {
  caseId: string;
  candidateId?: string;
  debtorMasterId?: string;
  provider: TraceProvider;
  searchType: TraceSearchType;
  response: TracersSearchResponse;
}

/**
 * Main entry point for processing Tracers/skip-trace response
 * Creates trace_run record and inserts all leads
 */
export async function processTracersResponse({
  caseId,
  candidateId,
  debtorMasterId,
  provider,
  searchType,
  response,
}: RunTracersParams): Promise<{ success: boolean; traceRunId?: string; leadsCreated: number; error?: string }> {
  try {
    // 1. Create trace_run record
    const { data: traceRun, error: traceError } = await supabase
      .from('trace_runs')
      .insert([{
        case_id: caseId,
        candidate_id: candidateId,
        debtor_master_id: debtorMasterId,
        provider,
        search_type: searchType,
        status: response.status === 'SUCCESS' ? 'SUCCESS' : response.status === 'PARTIAL' ? 'PARTIAL' : 'FAILED',
        cost_cents: response.cost_cents,
        raw_payload: JSON.parse(JSON.stringify(response)),
        completed_at: new Date().toISOString(),
        leads_created_count: 0,
      }])
      .select('id')
      .single();

    if (traceError || !traceRun) {
      console.error('Failed to create trace_run:', traceError);
      return { success: false, leadsCreated: 0, error: 'Failed to create trace run record' };
    }

    const traceRunId = traceRun.id;

    // 2. Map and insert all lead types
    const allLeads = mapTracersResponseToLeads(response, caseId, candidateId, traceRunId);
    
    // 3. Deduplicate leads
    const dedupedLeads = normalizeAndDedupeLeads(allLeads);

    // 4. Insert leads in batches
    let leadsCreated = 0;
    const batchSize = 50;

    for (let i = 0; i < dedupedLeads.length; i += batchSize) {
      const batch = dedupedLeads.slice(i, i + batchSize);
      const { error: insertError, count } = await supabase
        .from('debtor_intelligence_leads')
        .insert(batch as any[]);

      if (insertError) {
        console.error('Error inserting leads batch:', insertError);
      } else {
        leadsCreated += count || batch.length;
      }
    }

    // 5. Update trace_run with leads count
    await supabase
      .from('trace_runs')
      .update({ leads_created_count: leadsCreated })
      .eq('id', traceRunId);

    // 6. Log activity
    await supabase.from('case_activities').insert({
      case_id: caseId,
      activity_type: 'SkipTraceCompleted',
      description: `${provider} ${searchType} search completed - ${leadsCreated} leads found`,
      internal_only: true,
    });

    return { success: true, traceRunId, leadsCreated };
  } catch (error) {
    console.error('Error processing Tracers response:', error);
    return { success: false, leadsCreated: 0, error: String(error) };
  }
}

// ============================================
// LEAD MAPPING
// ============================================

interface LeadInsert {
  case_id: string;
  candidate_id?: string;
  trace_run_id: string;
  lead_type: string;
  source: string;
  confidence_score: number;
  status: string;
  first_seen?: string;
  last_seen?: string;
  data: Record<string, unknown>;
  dedupe_key?: string;
}

function mapTracersResponseToLeads(
  response: TracersSearchResponse,
  caseId: string,
  candidateId: string | undefined,
  traceRunId: string
): LeadInsert[] {
  const leads: LeadInsert[] = [];

  // Map addresses
  if (response.addresses) {
    for (const addr of response.addresses) {
      leads.push(mapAddressToLead(addr, caseId, candidateId, traceRunId));
    }
  }

  // Map phones
  if (response.phones) {
    for (const phone of response.phones) {
      leads.push(mapPhoneToLead(phone, caseId, candidateId, traceRunId));
    }
  }

  // Map emails
  if (response.emails) {
    for (const email of response.emails) {
      leads.push(mapEmailToLead(email, caseId, candidateId, traceRunId));
    }
  }

  // Map employers
  if (response.employers) {
    for (const emp of response.employers) {
      leads.push(mapEmployerToLead(emp, caseId, candidateId, traceRunId));
    }
  }

  // Map properties
  if (response.properties) {
    for (const prop of response.properties) {
      leads.push(mapPropertyToLead(prop, caseId, candidateId, traceRunId));
    }
  }

  // Map vehicles
  if (response.vehicles) {
    for (const veh of response.vehicles) {
      leads.push(mapVehicleToLead(veh, caseId, candidateId, traceRunId));
    }
  }

  // Map banking
  if (response.banking) {
    for (const bank of response.banking) {
      leads.push(mapBankingToLead(bank, caseId, candidateId, traceRunId));
    }
  }

  // Map civil records
  if (response.civil_records) {
    for (const civil of response.civil_records) {
      leads.push(mapCivilToLead(civil, caseId, candidateId, traceRunId));
    }
  }

  // Map criminal records
  if (response.criminal_records) {
    for (const crim of response.criminal_records) {
      leads.push(mapCriminalToLead(crim, caseId, candidateId, traceRunId));
    }
  }

  // Map bankruptcies
  if (response.bankruptcies) {
    for (const bk of response.bankruptcies) {
      leads.push(mapBankruptcyToLead(bk, caseId, candidateId, traceRunId));
    }
  }

  // Map marriages
  if (response.marriages) {
    for (const mar of response.marriages) {
      leads.push(mapMarriageToLead(mar, caseId, candidateId, traceRunId));
    }
  }

  // Map associates
  if (response.associates) {
    for (const assoc of response.associates) {
      leads.push(mapAssociateToLead(assoc, caseId, candidateId, traceRunId));
    }
  }

  // Map licenses
  if (response.licenses) {
    for (const lic of response.licenses) {
      leads.push(mapLicenseToLead(lic, caseId, candidateId, traceRunId));
    }
  }

  // Map businesses
  if (response.businesses) {
    for (const biz of response.businesses) {
      leads.push(mapBusinessToLead(biz, caseId, candidateId, traceRunId));
    }
  }

  // Map death record
  if (response.death_record && response.death_record.deceased) {
    leads.push(mapDeathToLead(response.death_record, caseId, candidateId, traceRunId));
  }

  return leads;
}

// ============================================
// INDIVIDUAL MAPPERS
// ============================================

function mapAddressToLead(
  addr: TracersAddressRecord,
  caseId: string,
  candidateId: string | undefined,
  traceRunId: string
): LeadInsert {
  const leadData: AddressLeadData = {
    address_line1: addr.address1,
    address_line2: addr.address2,
    city: addr.city,
    state: normalizeState(addr.state) || addr.state,
    zip_code: normalizeZipCode(addr.zip) || addr.zip,
    county: addr.county,
    address_type: mapAddressType(addr.type),
    ownership_status: mapOwnershipStatus(addr.ownership),
    is_current: addr.is_current ?? false,
    first_seen: normalizeDate(addr.first_seen) || undefined,
    last_seen: normalizeDate(addr.last_seen) || undefined,
    co_habitants: addr.co_habitants,
  };

  return {
    case_id: caseId,
    candidate_id: candidateId,
    trace_run_id: traceRunId,
    lead_type: 'address',
    source: 'TRACERS',
    confidence_score: addr.is_current ? 0.85 : 0.65,
    status: 'pending',
    first_seen: leadData.first_seen,
    last_seen: leadData.last_seen,
    data: leadData as unknown as Record<string, unknown>,
    dedupe_key: addressDedupeKey(addr.address1, addr.city, addr.state, addr.zip),
  };
}

function mapPhoneToLead(
  phone: TracersPhoneRecord,
  caseId: string,
  candidateId: string | undefined,
  traceRunId: string
): LeadInsert {
  const normalizedPhone = normalizePhone(phone.phone);
  
  const leadData: PhoneLeadData = {
    phone_number: normalizedPhone || phone.phone,
    phone_type: mapPhoneType(phone.type),
    carrier: phone.carrier,
    is_connected: phone.is_connected ?? true,
    is_current: phone.is_current ?? false,
    first_seen: normalizeDate(phone.first_seen) || undefined,
    last_seen: normalizeDate(phone.last_seen) || undefined,
    prepaid: phone.prepaid,
  };

  return {
    case_id: caseId,
    candidate_id: candidateId,
    trace_run_id: traceRunId,
    lead_type: 'phone',
    source: 'TRACERS',
    confidence_score: phone.is_connected ? 0.85 : 0.55,
    status: 'pending',
    first_seen: leadData.first_seen,
    last_seen: leadData.last_seen,
    data: leadData as unknown as Record<string, unknown>,
    dedupe_key: normalizedPhone ? phoneDedupeKey(normalizedPhone) : undefined,
  };
}

function mapEmailToLead(
  email: TracersEmailRecord,
  caseId: string,
  candidateId: string | undefined,
  traceRunId: string
): LeadInsert {
  const leadData: EmailLeadData = {
    email_address: email.email.toLowerCase().trim(),
    is_valid: email.is_valid ?? true,
    is_current: true,
    first_seen: normalizeDate(email.first_seen) || undefined,
    last_seen: normalizeDate(email.last_seen) || undefined,
    breach_count: email.breach_info?.count,
    breach_sources: email.breach_info?.sources,
  };

  return {
    case_id: caseId,
    candidate_id: candidateId,
    trace_run_id: traceRunId,
    lead_type: 'email',
    source: 'TRACERS',
    confidence_score: email.is_valid ? 0.80 : 0.50,
    status: 'pending',
    first_seen: leadData.first_seen,
    last_seen: leadData.last_seen,
    data: leadData as unknown as Record<string, unknown>,
    dedupe_key: emailDedupeKey(email.email),
  };
}

function mapEmployerToLead(
  emp: TracersEmployerRecord,
  caseId: string,
  candidateId: string | undefined,
  traceRunId: string
): LeadInsert {
  const leadData: EmploymentLeadData = {
    employer_name: emp.employer_name,
    employer_address: emp.address,
    employer_city: emp.city,
    employer_state: normalizeState(emp.state) || emp.state,
    employer_zip: normalizeZipCode(emp.zip) || emp.zip,
    employer_phone: normalizePhone(emp.phone) || emp.phone,
    employer_fax: emp.fax,
    employer_website: emp.website,
    employer_ein: emp.ein,
    job_title: emp.job_title,
    department: emp.department,
    income: emp.income,
    income_frequency: mapIncomeFrequency(emp.income_freq),
    start_date: normalizeDate(emp.start_date) || undefined,
    end_date: normalizeDate(emp.end_date) || undefined,
    is_current: emp.is_current ?? false,
  };

  return {
    case_id: caseId,
    candidate_id: candidateId,
    trace_run_id: traceRunId,
    lead_type: 'employment',
    source: 'TRACERS',
    confidence_score: emp.is_current ? 0.90 : 0.70,
    status: 'pending',
    first_seen: leadData.start_date,
    last_seen: leadData.end_date,
    data: leadData as unknown as Record<string, unknown>,
    dedupe_key: employerDedupeKey(emp.employer_name, emp.state),
  };
}

function mapPropertyToLead(
  prop: TracersPropertyRecord,
  caseId: string,
  candidateId: string | undefined,
  traceRunId: string
): LeadInsert {
  const leadData: PropertyLeadData = {
    property_address: prop.address,
    property_city: prop.city,
    property_state: normalizeState(prop.state) || prop.state,
    property_zip: normalizeZipCode(prop.zip) || prop.zip,
    property_county: prop.county,
    apn: prop.apn,
    property_type: mapPropertyType(prop.property_type),
    ownership_type: prop.ownership_type as PropertyLeadData['ownership_type'],
    co_owners: prop.co_owners,
    purchase_date: normalizeDate(prop.purchase_date) || undefined,
    purchase_price: prop.purchase_price,
    assessed_value: prop.assessed_value,
    market_value: prop.market_value,
    mortgage_amount: prop.mortgage,
    mortgage_lender: prop.lender,
    equity_estimate: prop.equity,
    lot_size: prop.lot_size,
    square_feet: prop.sq_ft,
    year_built: prop.year_built,
    bedrooms: prop.beds,
    bathrooms: prop.baths,
  };

  return {
    case_id: caseId,
    candidate_id: candidateId,
    trace_run_id: traceRunId,
    lead_type: 'property',
    source: 'TRACERS',
    confidence_score: 0.90,
    status: 'pending',
    data: leadData as unknown as Record<string, unknown>,
    dedupe_key: prop.apn ? `property:${prop.apn}` : addressDedupeKey(prop.address, prop.city, prop.state, prop.zip || ''),
  };
}

function mapVehicleToLead(
  veh: TracersVehicleRecord,
  caseId: string,
  candidateId: string | undefined,
  traceRunId: string
): LeadInsert {
  const leadData: VehicleLeadData = {
    vin: veh.vin,
    make: veh.make,
    model: veh.model,
    year: veh.year,
    color: veh.color,
    license_plate: veh.plate,
    license_state: normalizeState(veh.plate_state) || veh.plate_state,
    title_state: normalizeState(veh.title_state) || veh.title_state,
    registration_date: normalizeDate(veh.reg_date) || undefined,
    registration_expiry: normalizeDate(veh.reg_expiry) || undefined,
    ownership_type: veh.ownership as VehicleLeadData['ownership_type'],
    lienholder: veh.lienholder,
    lienholder_address: veh.lienholder_address,
    estimated_value: veh.value,
  };

  return {
    case_id: caseId,
    candidate_id: candidateId,
    trace_run_id: traceRunId,
    lead_type: 'vehicle',
    source: 'TRACERS',
    confidence_score: veh.vin ? 0.95 : 0.75,
    status: 'pending',
    data: leadData as unknown as Record<string, unknown>,
    dedupe_key: veh.vin ? `vehicle:${veh.vin}` : `vehicle:${veh.make}|${veh.model}|${veh.year}|${veh.plate}`,
  };
}

function mapBankingToLead(
  bank: TracersBankingRecord,
  caseId: string,
  candidateId: string | undefined,
  traceRunId: string
): LeadInsert {
  const relationship = (bank.relationship?.toUpperCase() || 'POSSIBLE') as BankingLeadData['relationship'];
  const likelihood = (bank.likelihood?.toUpperCase() || 'MEDIUM') as BankingLeadData['likelihood'];

  const leadData: BankingLeadData = {
    bank_name: bank.bank_name,
    bank_address: bank.address,
    bank_city: bank.city,
    bank_state: normalizeState(bank.state) || bank.state,
    bank_zip: normalizeZipCode(bank.zip) || bank.zip,
    bank_phone: normalizePhone(bank.phone) || bank.phone,
    bank_routing: bank.routing,
    account_type: bank.account_type as BankingLeadData['account_type'],
    relationship: ['CONFIRMED', 'LIKELY', 'POSSIBLE', 'HISTORICAL'].includes(relationship) ? relationship : 'POSSIBLE',
    likelihood: ['HIGH', 'MEDIUM', 'LOW'].includes(likelihood) ? likelihood : 'MEDIUM',
    first_seen: normalizeDate(bank.first_seen) || undefined,
    last_seen: normalizeDate(bank.last_seen) || undefined,
    source_type: bank.source as BankingLeadData['source_type'],
    is_current: true,
  };

  const confidenceMap = { CONFIRMED: 0.95, LIKELY: 0.80, POSSIBLE: 0.60, HISTORICAL: 0.40 };

  return {
    case_id: caseId,
    candidate_id: candidateId,
    trace_run_id: traceRunId,
    lead_type: 'bank',
    source: 'TRACERS',
    confidence_score: confidenceMap[leadData.relationship] || 0.60,
    status: 'pending',
    first_seen: leadData.first_seen,
    last_seen: leadData.last_seen,
    data: leadData as unknown as Record<string, unknown>,
    dedupe_key: `bank:${bank.bank_name.toLowerCase().trim()}`,
  };
}

function mapCivilToLead(
  civil: TracersCivilRecord,
  caseId: string,
  candidateId: string | undefined,
  traceRunId: string
): LeadInsert {
  const leadData: CivilLeadData = {
    case_number: civil.case_number,
    court_name: civil.court,
    court_type: mapCourtType(civil.court_type),
    court_state: normalizeState(civil.state) || civil.state,
    court_county: civil.county,
    case_type: civil.case_type as CivilLeadData['case_type'],
    filing_date: normalizeDate(civil.filing_date) || undefined,
    disposition_date: normalizeDate(civil.disposition_date) || undefined,
    disposition: civil.disposition,
    case_status: civil.status as CivilLeadData['case_status'],
    role: mapCaseRole(civil.role),
    opposing_party: civil.opposing_party,
    amount: civil.amount,
    attorney: civil.attorney,
  };

  return {
    case_id: caseId,
    candidate_id: candidateId,
    trace_run_id: traceRunId,
    lead_type: 'legal',
    source: 'TRACERS',
    confidence_score: 0.85,
    status: 'pending',
    first_seen: leadData.filing_date,
    last_seen: leadData.disposition_date,
    data: leadData as unknown as Record<string, unknown>,
    dedupe_key: `civil:${civil.case_number}|${civil.court}`,
  };
}

function mapCriminalToLead(
  crim: TracersCriminalRecord,
  caseId: string,
  candidateId: string | undefined,
  traceRunId: string
): LeadInsert {
  const leadData: CriminalLeadData = {
    case_number: crim.case_number,
    court_name: crim.court,
    court_state: normalizeState(crim.state) || crim.state,
    court_county: crim.county,
    offense: crim.offense,
    offense_date: normalizeDate(crim.offense_date) || undefined,
    offense_level: mapOffenseLevel(crim.level),
    offense_class: crim.class,
    disposition: crim.disposition,
    disposition_date: normalizeDate(crim.disposition_date) || undefined,
    sentence: crim.sentence,
    incarceration_facility: crim.facility,
    release_date: normalizeDate(crim.release_date) || undefined,
    arrest_date: normalizeDate(crim.arrest_date) || undefined,
    arresting_agency: crim.agency,
  };

  return {
    case_id: caseId,
    candidate_id: candidateId,
    trace_run_id: traceRunId,
    lead_type: 'legal',
    source: 'TRACERS',
    confidence_score: 0.85,
    status: 'pending',
    first_seen: leadData.offense_date || leadData.arrest_date,
    last_seen: leadData.disposition_date,
    data: { ...leadData, record_type: 'criminal' } as unknown as Record<string, unknown>,
    dedupe_key: crim.case_number ? `criminal:${crim.case_number}` : `criminal:${crim.offense}|${crim.offense_date}`,
  };
}

function mapBankruptcyToLead(
  bk: TracersBankruptcyRecord,
  caseId: string,
  candidateId: string | undefined,
  traceRunId: string
): LeadInsert {
  const leadData: BankruptcyLeadData = {
    case_number: bk.case_number,
    court_name: bk.court,
    court_state: normalizeState(bk.state) || bk.state,
    chapter: mapBankruptcyChapter(bk.chapter),
    filing_date: normalizeDate(bk.filing_date) || bk.filing_date,
    disposition: bk.disposition as BankruptcyLeadData['disposition'],
    disposition_date: normalizeDate(bk.disposition_date) || undefined,
    trustee_name: bk.trustee,
    trustee_phone: normalizePhone(bk.trustee_phone) || bk.trustee_phone,
    attorney_name: bk.attorney,
    total_debt: bk.debt,
    total_assets: bk.assets,
    is_active: !bk.disposition || bk.disposition === 'OPEN',
  };

  return {
    case_id: caseId,
    candidate_id: candidateId,
    trace_run_id: traceRunId,
    lead_type: 'legal',
    source: 'TRACERS',
    confidence_score: 0.95,
    status: 'pending',
    first_seen: normalizeDate(bk.filing_date) || undefined,
    last_seen: leadData.disposition_date,
    data: { ...leadData, record_type: 'bankruptcy' } as unknown as Record<string, unknown>,
    dedupe_key: `bankruptcy:${bk.case_number}`,
  };
}

function mapMarriageToLead(
  mar: TracersMarriageRecord,
  caseId: string,
  candidateId: string | undefined,
  traceRunId: string
): LeadInsert {
  const leadData: MarriageLeadData = {
    event_type: mar.type,
    spouse_name: mar.spouse_name,
    event_date: normalizeDate(mar.date) || undefined,
    event_state: normalizeState(mar.state) || mar.state,
    event_county: mar.county,
    certificate_number: mar.certificate,
    is_current: mar.type === 'MARRIAGE',
  };

  return {
    case_id: caseId,
    candidate_id: candidateId,
    trace_run_id: traceRunId,
    lead_type: 'relationship',
    source: 'TRACERS',
    confidence_score: 0.90,
    status: 'pending',
    first_seen: leadData.event_date,
    data: { ...leadData, record_type: 'marriage' } as unknown as Record<string, unknown>,
    dedupe_key: `marriage:${mar.spouse_name}|${mar.type}|${mar.date}`,
  };
}

function mapAssociateToLead(
  assoc: TracersAssociateRecord,
  caseId: string,
  candidateId: string | undefined,
  traceRunId: string
): LeadInsert {
  const leadData: AssociateLeadData = {
    associate_name: assoc.name,
    relationship: mapRelationship(assoc.relationship),
    shared_addresses: assoc.shared_addresses,
    shared_phones: assoc.shared_phones,
    first_seen: normalizeDate(assoc.first_seen) || undefined,
    last_seen: normalizeDate(assoc.last_seen) || undefined,
    is_current: true,
    age: assoc.age,
    ssn_last4: assoc.ssn_last4,
  };

  return {
    case_id: caseId,
    candidate_id: candidateId,
    trace_run_id: traceRunId,
    lead_type: 'relationship',
    source: 'TRACERS',
    confidence_score: 0.75,
    status: 'pending',
    first_seen: leadData.first_seen,
    last_seen: leadData.last_seen,
    data: { ...leadData, record_type: 'associate' } as unknown as Record<string, unknown>,
    dedupe_key: `associate:${assoc.name.toLowerCase().trim()}`,
  };
}

function mapLicenseToLead(
  lic: TracersLicenseRecord,
  caseId: string,
  candidateId: string | undefined,
  traceRunId: string
): LeadInsert {
  const leadData: LicenseLeadData = {
    license_type: lic.type as LicenseLeadData['license_type'],
    license_number: lic.number,
    license_state: normalizeState(lic.state) || lic.state,
    license_name: lic.name,
    issue_date: normalizeDate(lic.issue_date) || undefined,
    expiry_date: normalizeDate(lic.expiry) || undefined,
    status: lic.status as LicenseLeadData['status'] || 'UNKNOWN',
    issuing_authority: lic.authority,
    profession: lic.profession,
  };

  return {
    case_id: caseId,
    candidate_id: candidateId,
    trace_run_id: traceRunId,
    lead_type: 'identity',
    source: 'TRACERS',
    confidence_score: 0.85,
    status: 'pending',
    first_seen: leadData.issue_date,
    last_seen: leadData.expiry_date,
    data: { ...leadData, record_type: 'license' } as unknown as Record<string, unknown>,
    dedupe_key: `license:${lic.type}|${lic.number}|${lic.state}`,
  };
}

function mapBusinessToLead(
  biz: TracersBusinessRecord,
  caseId: string,
  candidateId: string | undefined,
  traceRunId: string
): LeadInsert {
  const leadData: BusinessLeadData = {
    business_name: biz.name,
    business_type: biz.type as BusinessLeadData['business_type'],
    role: biz.role as BusinessLeadData['role'] || 'UNKNOWN',
    title: biz.title,
    ein: biz.ein,
    sos_number: biz.sos_number,
    sos_state: normalizeState(biz.sos_state) || biz.sos_state,
    registration_date: normalizeDate(biz.reg_date) || undefined,
    status: biz.status as BusinessLeadData['status'],
    business_address: biz.address,
    business_city: biz.city,
    business_state: normalizeState(biz.state) || biz.state,
    business_zip: normalizeZipCode(biz.zip) || biz.zip,
    business_phone: normalizePhone(biz.phone) || biz.phone,
    ucc_filings: biz.ucc_count,
    annual_revenue: biz.revenue,
    employee_count: biz.employees,
  };

  return {
    case_id: caseId,
    candidate_id: candidateId,
    trace_run_id: traceRunId,
    lead_type: 'business',
    source: 'TRACERS',
    confidence_score: 0.85,
    status: 'pending',
    first_seen: leadData.registration_date,
    data: leadData as unknown as Record<string, unknown>,
    dedupe_key: biz.ein ? `business:${biz.ein}` : `business:${biz.name.toLowerCase().trim()}|${biz.sos_state}`,
  };
}

function mapDeathToLead(
  death: TracersDeathRecord,
  caseId: string,
  candidateId: string | undefined,
  traceRunId: string
): LeadInsert {
  const leadData: DeathLeadData = {
    is_deceased: death.deceased,
    death_date: normalizeDate(death.date) || undefined,
    death_state: normalizeState(death.state) || death.state,
    death_city: death.city,
    ssn_matches: death.ssn_match ?? false,
    source: death.source,
    obituary_url: death.obituary_url,
  };

  return {
    case_id: caseId,
    candidate_id: candidateId,
    trace_run_id: traceRunId,
    lead_type: 'identity',
    source: 'TRACERS',
    confidence_score: death.ssn_match ? 0.99 : 0.85,
    status: 'verified',
    first_seen: leadData.death_date,
    data: { ...leadData, record_type: 'death' } as unknown as Record<string, unknown>,
    dedupe_key: `death:${death.date}|${death.state}`,
  };
}

// ============================================
// DEDUPLICATION
// ============================================

function normalizeAndDedupeLeads(leads: LeadInsert[]): LeadInsert[] {
  const seen = new Map<string, LeadInsert>();

  for (const lead of leads) {
    if (!lead.dedupe_key) {
      // No dedupe key - always include
      seen.set(`unique:${Math.random()}`, lead);
      continue;
    }

    const existing = seen.get(lead.dedupe_key);
    if (!existing) {
      seen.set(lead.dedupe_key, lead);
    } else {
      // Keep the one with higher confidence
      if (lead.confidence_score > existing.confidence_score) {
        seen.set(lead.dedupe_key, lead);
      }
    }
  }

  return Array.from(seen.values()).map(({ dedupe_key, ...lead }) => lead);
}
