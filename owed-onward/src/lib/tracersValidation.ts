/**
 * Tracers Data Normalization & Validation Helpers
 * Based on ChatGPT-provided pseudo-code specifications
 */

// ============================================
// PHONE NORMALIZATION
// ============================================

/**
 * Normalize phone number to consistent format (digits only, 10 chars)
 */
export function normalizePhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  
  // Remove all non-digit characters
  const digits = phone.replace(/\D/g, '');
  
  // Handle country code prefix
  if (digits.length === 11 && digits.startsWith('1')) {
    return digits.slice(1);
  }
  
  // Return only if valid 10-digit US phone
  if (digits.length === 10) {
    return digits;
  }
  
  return null;
}

/**
 * Format phone for display (XXX) XXX-XXXX
 */
export function formatPhoneDisplay(phone: string | null | undefined): string {
  const normalized = normalizePhone(phone);
  if (!normalized) return phone || '';
  
  return `(${normalized.slice(0, 3)}) ${normalized.slice(3, 6)}-${normalized.slice(6)}`;
}

/**
 * Map raw phone type to standard enum
 */
export function mapPhoneType(type: string | null | undefined): 'MOBILE' | 'LANDLINE' | 'VOIP' | 'UNKNOWN' {
  if (!type) return 'UNKNOWN';
  
  const normalized = type.toUpperCase().trim();
  
  if (['MOBILE', 'CELL', 'CELLULAR', 'WIRELESS'].includes(normalized)) {
    return 'MOBILE';
  }
  if (['LANDLINE', 'LAND', 'HOME', 'FIXED', 'POTS'].includes(normalized)) {
    return 'LANDLINE';
  }
  if (['VOIP', 'INTERNET', 'VIRTUAL'].includes(normalized)) {
    return 'VOIP';
  }
  
  return 'UNKNOWN';
}

// ============================================
// DATE NORMALIZATION
// ============================================

/**
 * Normalize date to ISO format (YYYY-MM-DD)
 */
export function normalizeDate(date: string | null | undefined): string | null {
  if (!date) return null;
  
  try {
    // Handle common formats
    const cleaned = date.trim();
    
    // Already ISO format
    if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) {
      return cleaned;
    }
    
    // MM/DD/YYYY format
    if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(cleaned)) {
      const [month, day, year] = cleaned.split('/');
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    
    // MM-DD-YYYY format
    if (/^\d{1,2}-\d{1,2}-\d{4}$/.test(cleaned)) {
      const [month, day, year] = cleaned.split('-');
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    
    // Try Date parsing as fallback
    const parsed = new Date(cleaned);
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString().split('T')[0];
    }
    
    return null;
  } catch {
    return null;
  }
}

/**
 * Format date for display
 */
export function formatDateDisplay(date: string | null | undefined): string {
  if (!date) return '';
  
  const normalized = normalizeDate(date);
  if (!normalized) return date;
  
  try {
    const [year, month, day] = normalized.split('-');
    return `${month}/${day}/${year}`;
  } catch {
    return date;
  }
}

// ============================================
// STATE NORMALIZATION
// ============================================

const STATE_ABBREV_MAP: Record<string, string> = {
  'ALABAMA': 'AL', 'ALASKA': 'AK', 'ARIZONA': 'AZ', 'ARKANSAS': 'AR',
  'CALIFORNIA': 'CA', 'COLORADO': 'CO', 'CONNECTICUT': 'CT', 'DELAWARE': 'DE',
  'FLORIDA': 'FL', 'GEORGIA': 'GA', 'HAWAII': 'HI', 'IDAHO': 'ID',
  'ILLINOIS': 'IL', 'INDIANA': 'IN', 'IOWA': 'IA', 'KANSAS': 'KS',
  'KENTUCKY': 'KY', 'LOUISIANA': 'LA', 'MAINE': 'ME', 'MARYLAND': 'MD',
  'MASSACHUSETTS': 'MA', 'MICHIGAN': 'MI', 'MINNESOTA': 'MN', 'MISSISSIPPI': 'MS',
  'MISSOURI': 'MO', 'MONTANA': 'MT', 'NEBRASKA': 'NE', 'NEVADA': 'NV',
  'NEW HAMPSHIRE': 'NH', 'NEW JERSEY': 'NJ', 'NEW MEXICO': 'NM', 'NEW YORK': 'NY',
  'NORTH CAROLINA': 'NC', 'NORTH DAKOTA': 'ND', 'OHIO': 'OH', 'OKLAHOMA': 'OK',
  'OREGON': 'OR', 'PENNSYLVANIA': 'PA', 'RHODE ISLAND': 'RI', 'SOUTH CAROLINA': 'SC',
  'SOUTH DAKOTA': 'SD', 'TENNESSEE': 'TN', 'TEXAS': 'TX', 'UTAH': 'UT',
  'VERMONT': 'VT', 'VIRGINIA': 'VA', 'WASHINGTON': 'WA', 'WEST VIRGINIA': 'WV',
  'WISCONSIN': 'WI', 'WYOMING': 'WY', 'DISTRICT OF COLUMBIA': 'DC'
};

const VALID_STATE_ABBREVS = new Set(Object.values(STATE_ABBREV_MAP));

/**
 * Normalize state to 2-letter abbreviation
 */
export function normalizeState(state: string | null | undefined): string | null {
  if (!state) return null;
  
  const cleaned = state.toUpperCase().trim();
  
  // Already a valid abbreviation
  if (VALID_STATE_ABBREVS.has(cleaned)) {
    return cleaned;
  }
  
  // Full state name
  if (STATE_ABBREV_MAP[cleaned]) {
    return STATE_ABBREV_MAP[cleaned];
  }
  
  return null;
}

// ============================================
// COURT TYPE MAPPING
// ============================================

export function mapCourtType(type: string | null | undefined): 'DISTRICT' | 'CIRCUIT' | 'SUPERIOR' | 'MUNICIPAL' | 'SMALL_CLAIMS' | 'FEDERAL' | 'OTHER' {
  if (!type) return 'OTHER';
  
  const normalized = type.toUpperCase().trim();
  
  if (normalized.includes('DISTRICT')) return 'DISTRICT';
  if (normalized.includes('CIRCUIT')) return 'CIRCUIT';
  if (normalized.includes('SUPERIOR')) return 'SUPERIOR';
  if (normalized.includes('MUNICIPAL') || normalized.includes('CITY')) return 'MUNICIPAL';
  if (normalized.includes('SMALL CLAIMS') || normalized.includes('SMALL')) return 'SMALL_CLAIMS';
  if (normalized.includes('FEDERAL') || normalized.includes('BANKRUPTCY')) return 'FEDERAL';
  
  return 'OTHER';
}

// ============================================
// CASE ROLE MAPPING
// ============================================

export function mapCaseRole(role: string | null | undefined): 'DEFENDANT' | 'PLAINTIFF' | 'RESPONDENT' | 'PETITIONER' | 'DEBTOR' | 'CREDITOR' {
  if (!role) return 'DEFENDANT';
  
  const normalized = role.toUpperCase().trim();
  
  if (normalized.includes('PLAINTIFF')) return 'PLAINTIFF';
  if (normalized.includes('DEFENDANT')) return 'DEFENDANT';
  if (normalized.includes('RESPONDENT')) return 'RESPONDENT';
  if (normalized.includes('PETITIONER')) return 'PETITIONER';
  if (normalized.includes('DEBTOR')) return 'DEBTOR';
  if (normalized.includes('CREDITOR')) return 'CREDITOR';
  
  return 'DEFENDANT';
}

// ============================================
// OFFENSE LEVEL MAPPING
// ============================================

export function mapOffenseLevel(level: string | null | undefined): 'FELONY' | 'MISDEMEANOR' | 'INFRACTION' | 'UNKNOWN' {
  if (!level) return 'UNKNOWN';
  
  const normalized = level.toUpperCase().trim();
  
  if (normalized.includes('FELONY') || normalized.includes('F')) return 'FELONY';
  if (normalized.includes('MISDEMEANOR') || normalized.includes('MISD') || normalized === 'M') return 'MISDEMEANOR';
  if (normalized.includes('INFRACTION') || normalized.includes('VIOLATION') || normalized === 'I') return 'INFRACTION';
  
  return 'UNKNOWN';
}

// ============================================
// BANKRUPTCY CHAPTER MAPPING
// ============================================

export function mapBankruptcyChapter(chapter: string | null | undefined): '7' | '11' | '13' | 'UNKNOWN' {
  if (!chapter) return 'UNKNOWN';
  
  const cleaned = chapter.replace(/\D/g, '');
  
  if (cleaned === '7') return '7';
  if (cleaned === '11') return '11';
  if (cleaned === '13') return '13';
  
  return 'UNKNOWN';
}

// ============================================
// RELATIONSHIP MAPPING
// ============================================

export function mapRelationship(rel: string | null | undefined): 'SPOUSE' | 'EX_SPOUSE' | 'PARENT' | 'CHILD' | 'SIBLING' | 'RELATIVE' | 'ROOMMATE' | 'BUSINESS_PARTNER' | 'ASSOCIATE' | 'UNKNOWN' {
  if (!rel) return 'UNKNOWN';
  
  const normalized = rel.toUpperCase().trim();
  
  if (normalized.includes('SPOUSE') || normalized.includes('WIFE') || normalized.includes('HUSBAND')) {
    if (normalized.includes('EX') || normalized.includes('FORMER')) return 'EX_SPOUSE';
    return 'SPOUSE';
  }
  if (normalized.includes('PARENT') || normalized.includes('MOTHER') || normalized.includes('FATHER')) return 'PARENT';
  if (normalized.includes('CHILD') || normalized.includes('SON') || normalized.includes('DAUGHTER')) return 'CHILD';
  if (normalized.includes('SIBLING') || normalized.includes('BROTHER') || normalized.includes('SISTER')) return 'SIBLING';
  if (normalized.includes('RELATIVE') || normalized.includes('AUNT') || normalized.includes('UNCLE') || normalized.includes('COUSIN')) return 'RELATIVE';
  if (normalized.includes('ROOMMATE') || normalized.includes('ROOM MATE')) return 'ROOMMATE';
  if (normalized.includes('BUSINESS') || normalized.includes('PARTNER')) return 'BUSINESS_PARTNER';
  if (normalized.includes('ASSOCIATE') || normalized.includes('FRIEND')) return 'ASSOCIATE';
  
  return 'UNKNOWN';
}

// ============================================
// PROPERTY TYPE MAPPING
// ============================================

export function mapPropertyType(type: string | null | undefined): 'SINGLE_FAMILY' | 'CONDO' | 'TOWNHOUSE' | 'MULTI_FAMILY' | 'COMMERCIAL' | 'LAND' | 'OTHER' {
  if (!type) return 'OTHER';
  
  const normalized = type.toUpperCase().trim();
  
  if (normalized.includes('SINGLE') || normalized.includes('SFR') || normalized.includes('HOUSE')) return 'SINGLE_FAMILY';
  if (normalized.includes('CONDO')) return 'CONDO';
  if (normalized.includes('TOWNHOUSE') || normalized.includes('TOWN HOME')) return 'TOWNHOUSE';
  if (normalized.includes('MULTI') || normalized.includes('DUPLEX') || normalized.includes('TRIPLEX') || normalized.includes('APARTMENT')) return 'MULTI_FAMILY';
  if (normalized.includes('COMMERCIAL') || normalized.includes('OFFICE') || normalized.includes('RETAIL')) return 'COMMERCIAL';
  if (normalized.includes('LAND') || normalized.includes('LOT') || normalized.includes('VACANT')) return 'LAND';
  
  return 'OTHER';
}

// ============================================
// ADDRESS TYPE MAPPING
// ============================================

export function mapAddressType(type: string | null | undefined): 'RESIDENTIAL' | 'COMMERCIAL' | 'PO_BOX' | 'UNKNOWN' {
  if (!type) return 'UNKNOWN';
  
  const normalized = type.toUpperCase().trim();
  
  if (normalized.includes('RESIDENTIAL') || normalized.includes('HOME') || normalized.includes('HOUSE')) return 'RESIDENTIAL';
  if (normalized.includes('COMMERCIAL') || normalized.includes('BUSINESS') || normalized.includes('WORK')) return 'COMMERCIAL';
  if (normalized.includes('PO BOX') || normalized.includes('P.O.') || normalized.includes('POST OFFICE')) return 'PO_BOX';
  
  return 'UNKNOWN';
}

// ============================================
// OWNERSHIP STATUS MAPPING
// ============================================

export function mapOwnershipStatus(status: string | null | undefined): 'OWNS' | 'RENTS' | 'UNKNOWN' {
  if (!status) return 'UNKNOWN';
  
  const normalized = status.toUpperCase().trim();
  
  if (normalized.includes('OWN') || normalized.includes('OWNER')) return 'OWNS';
  if (normalized.includes('RENT') || normalized.includes('LEASE') || normalized.includes('TENANT')) return 'RENTS';
  
  return 'UNKNOWN';
}

// ============================================
// VEHICLE TYPE MAPPING
// ============================================

export function mapVehicleType(type: string | null | undefined): 'CAR' | 'TRUCK' | 'SUV' | 'MOTORCYCLE' | 'RV' | 'BOAT' | 'OTHER' {
  if (!type) return 'OTHER';
  
  const normalized = type.toUpperCase().trim();
  
  if (normalized.includes('CAR') || normalized.includes('SEDAN') || normalized.includes('COUPE')) return 'CAR';
  if (normalized.includes('TRUCK') || normalized.includes('PICKUP')) return 'TRUCK';
  if (normalized.includes('SUV') || normalized.includes('CROSSOVER')) return 'SUV';
  if (normalized.includes('MOTORCYCLE') || normalized.includes('BIKE')) return 'MOTORCYCLE';
  if (normalized.includes('RV') || normalized.includes('MOTORHOME') || normalized.includes('CAMPER')) return 'RV';
  if (normalized.includes('BOAT') || normalized.includes('VESSEL') || normalized.includes('WATERCRAFT')) return 'BOAT';
  
  return 'OTHER';
}

// ============================================
// EMPLOYMENT TYPE MAPPING
// ============================================

export function mapEmploymentType(type: string | null | undefined): 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'GIG' | 'UNKNOWN' {
  if (!type) return 'UNKNOWN';
  
  const normalized = type.toUpperCase().trim();
  
  if (normalized.includes('FULL') || normalized.includes('FT')) return 'FULL_TIME';
  if (normalized.includes('PART') || normalized.includes('PT')) return 'PART_TIME';
  if (normalized.includes('CONTRACT') || normalized.includes('TEMP') || normalized.includes('1099')) return 'CONTRACT';
  if (normalized.includes('GIG') || normalized.includes('FREELANCE') || normalized.includes('UBER') || normalized.includes('DOORDASH')) return 'GIG';
  
  return 'UNKNOWN';
}

// ============================================
// INCOME FREQUENCY MAPPING
// ============================================

export function mapIncomeFrequency(freq: string | null | undefined): 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY' | 'ANNUAL' | undefined {
  if (!freq) return undefined;
  
  const normalized = freq.toUpperCase().trim();
  
  if (normalized.includes('WEEK') && !normalized.includes('BI')) return 'WEEKLY';
  if (normalized.includes('BIWEEK') || normalized.includes('BI-WEEK') || normalized.includes('EVERY 2')) return 'BIWEEKLY';
  if (normalized.includes('MONTH')) return 'MONTHLY';
  if (normalized.includes('ANNUAL') || normalized.includes('YEAR')) return 'ANNUAL';
  
  return undefined;
}

// ============================================
// SSN VALIDATION
// ============================================

/**
 * Normalize SSN to XXX-XX-XXXX format or return last 4
 */
export function normalizeSSN(ssn: string | null | undefined): { full?: string; last4?: string } {
  if (!ssn) return {};
  
  const digits = ssn.replace(/\D/g, '');
  
  if (digits.length === 9) {
    return {
      full: `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`,
      last4: digits.slice(5)
    };
  }
  
  if (digits.length === 4) {
    return { last4: digits };
  }
  
  return {};
}

/**
 * Mask SSN for display
 */
export function maskSSN(ssn: string | null | undefined): string {
  const normalized = normalizeSSN(ssn);
  
  if (normalized.full) {
    return `***-**-${normalized.last4}`;
  }
  
  if (normalized.last4) {
    return `***-**-${normalized.last4}`;
  }
  
  return '***-**-****';
}

// ============================================
// ZIP CODE VALIDATION
// ============================================

export function normalizeZipCode(zip: string | null | undefined): string | null {
  if (!zip) return null;
  
  const digits = zip.replace(/\D/g, '');
  
  // Standard 5-digit ZIP
  if (digits.length >= 5) {
    return digits.slice(0, 5);
  }
  
  // Pad with leading zeros if needed
  if (digits.length > 0 && digits.length < 5) {
    return digits.padStart(5, '0');
  }
  
  return null;
}

// ============================================
// CURRENCY PARSING
// ============================================

export function parseCurrency(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  
  if (typeof value === 'number') {
    return isNaN(value) ? null : value;
  }
  
  // Remove currency symbols, commas, spaces
  const cleaned = value.replace(/[$,\s]/g, '');
  const parsed = parseFloat(cleaned);
  
  return isNaN(parsed) ? null : parsed;
}

/**
 * Format currency for display
 */
export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined) return '';
  
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}

// ============================================
// DEDUPLICATION KEYS
// ============================================

/**
 * Generate deduplication key for phone leads
 */
export function phoneDedupeKey(phone: string): string {
  const normalized = normalizePhone(phone);
  return normalized ? `phone:${normalized}` : '';
}

/**
 * Generate deduplication key for email leads
 */
export function emailDedupeKey(email: string): string {
  return `email:${email.toLowerCase().trim()}`;
}

/**
 * Generate deduplication key for address leads
 */
export function addressDedupeKey(address: string, city: string, state: string, zip: string): string {
  const normalizedState = normalizeState(state) || state;
  const normalizedZip = normalizeZipCode(zip) || zip;
  const normalizedAddress = address.toLowerCase().trim().replace(/[.,#]/g, '').replace(/\s+/g, ' ');
  const normalizedCity = city.toLowerCase().trim();
  
  return `address:${normalizedAddress}|${normalizedCity}|${normalizedState}|${normalizedZip}`;
}

/**
 * Generate deduplication key for employer leads
 */
export function employerDedupeKey(employer: string, state?: string): string {
  const normalizedEmployer = employer.toLowerCase().trim().replace(/[.,&]/g, '').replace(/\s+/g, ' ');
  const normalizedState = state ? (normalizeState(state) || state) : '';
  
  return `employer:${normalizedEmployer}|${normalizedState}`;
}
