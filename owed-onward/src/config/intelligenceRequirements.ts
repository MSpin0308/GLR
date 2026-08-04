/**
 * Intelligence Requirements Configuration
 * 
 * Maps each enforcement category to the data fields required to proceed,
 * helping staff understand what information they need to collect.
 */

import { EnforcementCategoryId } from "./enforcementCategories";

export type DataSource = "client_intake" | "investigation" | "public_records" | "court_records" | "skip_trace";

export interface IntelligenceField {
  field: string;
  label: string;
  description: string;
  source: DataSource;
  table: "cases" | "debtor_assets";
  assetType?: string; // For debtor_assets, which asset_type value
}

export interface CategoryIntelligence {
  categoryId: EnforcementCategoryId;
  required: IntelligenceField[];
  recommended: IntelligenceField[];
  prerequisites: string[]; // Other enforcement categories that must be done first
  decisionPoints: DecisionPoint[];
}

export interface DecisionPoint {
  question: string;
  field?: string; // Optional field to check
  yesPath: string;
  noPath: string;
}

// Common intelligence fields used across categories
const EMPLOYMENT_FIELDS: IntelligenceField[] = [
  {
    field: "employer_name",
    label: "Employer Name",
    description: "Legal name of debtor's current employer",
    source: "client_intake",
    table: "cases"
  },
  {
    field: "employer_address",
    label: "Employer Address",
    description: "Physical address for service of process",
    source: "client_intake",
    table: "cases"
  },
  {
    field: "employer_phone",
    label: "Employer Phone",
    description: "Phone number for employer verification",
    source: "investigation",
    table: "cases"
  }
];

const BANK_FIELDS: IntelligenceField[] = [
  {
    field: "institution_name",
    label: "Bank Name",
    description: "Name of financial institution",
    source: "client_intake",
    table: "debtor_assets",
    assetType: "bank_account"
  },
  {
    field: "address",
    label: "Bank Branch Address",
    description: "Address for service of levy",
    source: "investigation",
    table: "debtor_assets",
    assetType: "bank_account"
  },
  {
    field: "account_number",
    label: "Account Number (Last 4)",
    description: "Last 4 digits to identify account",
    source: "client_intake",
    table: "debtor_assets",
    assetType: "bank_account"
  }
];

const PROPERTY_FIELDS: IntelligenceField[] = [
  {
    field: "address",
    label: "Property Address",
    description: "Physical address of real property",
    source: "public_records",
    table: "debtor_assets",
    assetType: "real_estate"
  },
  {
    field: "county",
    label: "Property County",
    description: "County where property is located (for lien filing)",
    source: "public_records",
    table: "debtor_assets",
    assetType: "real_estate"
  },
  {
    field: "estimated_value",
    label: "Estimated Value",
    description: "Approximate property value for equity analysis",
    source: "public_records",
    table: "debtor_assets",
    assetType: "real_estate"
  }
];

const VEHICLE_FIELDS: IntelligenceField[] = [
  {
    field: "description",
    label: "Vehicle Description",
    description: "Year, make, model of vehicle",
    source: "client_intake",
    table: "debtor_assets",
    assetType: "vehicle"
  },
  {
    field: "vin",
    label: "VIN",
    description: "Vehicle Identification Number",
    source: "investigation",
    table: "debtor_assets",
    assetType: "vehicle"
  },
  {
    field: "license_plate",
    label: "License Plate",
    description: "License plate number and state",
    source: "investigation",
    table: "debtor_assets",
    assetType: "vehicle"
  }
];

const JUDGMENT_DOCKETED_FIELDS: IntelligenceField[] = [
  {
    field: "judgment_docketed",
    label: "Judgment Docketed",
    description: "Whether judgment has been docketed in the county",
    source: "court_records",
    table: "cases"
  },
  {
    field: "judgment_docketed_date",
    label: "Docketing Date",
    description: "Date judgment was docketed",
    source: "court_records",
    table: "cases"
  },
  {
    field: "judgment_docketed_county",
    label: "Docketing County",
    description: "County where judgment is docketed",
    source: "court_records",
    table: "cases"
  }
];

// Intelligence requirements for each enforcement category
export const intelligenceRequirements: CategoryIntelligence[] = [
  // === COLLECTION ACTIONS ===
  {
    categoryId: "wage_garnishment",
    required: EMPLOYMENT_FIELDS,
    recommended: [
      {
        field: "has_existing_garnishment",
        label: "Existing Garnishments",
        description: "Whether employer already has garnishments on debtor",
        source: "investigation",
        table: "debtor_assets",
        assetType: "employment"
      },
      {
        field: "public_assistance_recipient",
        label: "Public Assistance",
        description: "If receiving benefits, may have exemptions",
        source: "investigation",
        table: "debtor_assets",
        assetType: "employment"
      }
    ],
    prerequisites: ["judgment_docketing"],
    decisionPoints: [
      {
        question: "Does debtor claim an exemption?",
        yesPath: "Pause withholding; evaluate claim under exemption statutes",
        noPath: "Proceed to serve employer"
      },
      {
        question: "Is this a child support judgment?",
        field: "is_child_support_judgment",
        yesPath: "Use child support limits and JGM704 form",
        noPath: "Use standard limits and JGM703 form"
      },
      {
        question: "Are there multiple garnishments already?",
        field: "has_existing_garnishment",
        yesPath: "Follow priority rules per § 571.923",
        noPath: "Standard withholding calculations apply"
      }
    ]
  },
  {
    categoryId: "bank_levy",
    required: BANK_FIELDS,
    recommended: [
      {
        field: "direct_deposit_bank",
        label: "Direct Deposit Bank",
        description: "Bank where wages are deposited",
        source: "client_intake",
        table: "cases"
      }
    ],
    prerequisites: ["judgment_docketing"],
    decisionPoints: [
      {
        question: "Is this a joint account?",
        yesPath: "May need to determine ownership percentages",
        noPath: "Proceed with standard levy"
      }
    ]
  },
  {
    categoryId: "earnings_withholding",
    required: EMPLOYMENT_FIELDS,
    recommended: [],
    prerequisites: ["judgment_docketing"],
    decisionPoints: []
  },
  {
    categoryId: "non_earnings_garnishment",
    required: [
      {
        field: "third_party_name",
        label: "Third Party Name",
        description: "Name of person/entity holding debtor's property",
        source: "investigation",
        table: "debtor_assets",
        assetType: "other"
      }
    ],
    recommended: [],
    prerequisites: ["judgment_docketing"],
    decisionPoints: []
  },
  {
    categoryId: "till_tap",
    required: [
      {
        field: "debtor_business_name",
        label: "Business Name",
        description: "Name of debtor's business",
        source: "client_intake",
        table: "cases"
      },
      {
        field: "debtor_business_address",
        label: "Business Address",
        description: "Physical location of business",
        source: "client_intake",
        table: "cases"
      }
    ],
    recommended: [
      {
        field: "debtor_work_schedule",
        label: "Business Hours",
        description: "When business is open (for timing)",
        source: "investigation",
        table: "cases"
      }
    ],
    prerequisites: ["judgment_docketing"],
    decisionPoints: []
  },
  {
    categoryId: "keeper_levy",
    required: [
      {
        field: "debtor_business_name",
        label: "Business Name",
        description: "Name of debtor's business",
        source: "client_intake",
        table: "cases"
      },
      {
        field: "debtor_business_address",
        label: "Business Address",
        description: "Physical location of business",
        source: "client_intake",
        table: "cases"
      }
    ],
    recommended: [],
    prerequisites: ["judgment_docketing"],
    decisionPoints: []
  },
  {
    categoryId: "safe_deposit_box",
    required: [
      ...BANK_FIELDS,
      {
        field: "safe_deposit_box",
        label: "Safe Deposit Box",
        description: "Confirmation debtor has a safe deposit box",
        source: "investigation",
        table: "debtor_assets",
        assetType: "bank_account"
      }
    ],
    recommended: [],
    prerequisites: ["judgment_docketing"],
    decisionPoints: []
  },
  {
    categoryId: "vehicle_levy",
    required: VEHICLE_FIELDS,
    recommended: [
      {
        field: "debtor_address_line1",
        label: "Debtor Address",
        description: "Where vehicle is likely parked",
        source: "client_intake",
        table: "cases"
      }
    ],
    prerequisites: ["judgment_docketing"],
    decisionPoints: [
      {
        question: "Is there a lien on the vehicle?",
        yesPath: "Calculate equity after lien payoff",
        noPath: "Proceed with levy if value justifies costs"
      }
    ]
  },
  {
    categoryId: "property_seizure",
    required: [
      {
        field: "debtor_address_line1",
        label: "Debtor Address",
        description: "Location of personal property",
        source: "client_intake",
        table: "cases"
      }
    ],
    recommended: [],
    prerequisites: ["judgment_docketing"],
    decisionPoints: []
  },
  {
    categoryId: "business_asset_seizure",
    required: [
      {
        field: "debtor_business_name",
        label: "Business Name",
        description: "Name of debtor's business",
        source: "client_intake",
        table: "cases"
      },
      {
        field: "debtor_business_address",
        label: "Business Address",
        description: "Physical location of business assets",
        source: "client_intake",
        table: "cases"
      }
    ],
    recommended: [],
    prerequisites: ["judgment_docketing"],
    decisionPoints: []
  },
  {
    categoryId: "third_party_levy",
    required: [
      {
        field: "third_party_name",
        label: "Third Party Name",
        description: "Name of tenant, vendor, or other party owing debtor",
        source: "investigation",
        table: "debtor_assets",
        assetType: "other"
      }
    ],
    recommended: [],
    prerequisites: ["judgment_docketing"],
    decisionPoints: []
  },

  // === LIENS ===
  {
    categoryId: "real_estate_lien",
    required: PROPERTY_FIELDS,
    recommended: [...JUDGMENT_DOCKETED_FIELDS],
    prerequisites: ["judgment_docketing"],
    decisionPoints: [
      {
        question: "Is property in a different county than judgment?",
        yesPath: "Need to transcript judgment to that county first",
        noPath: "Can file lien in same county"
      }
    ]
  },
  {
    categoryId: "ucc_lien",
    required: [
      {
        field: "debtor_business_name",
        label: "Business Name",
        description: "Legal name for UCC filing",
        source: "client_intake",
        table: "cases"
      }
    ],
    recommended: [],
    prerequisites: [],
    decisionPoints: []
  },

  // === DISCOVERY ===
  {
    categoryId: "debtor_interrogatories",
    required: [
      {
        field: "debtor_address_line1",
        label: "Debtor Address",
        description: "Address for service of interrogatories",
        source: "client_intake",
        table: "cases"
      }
    ],
    recommended: [],
    prerequisites: [],
    decisionPoints: []
  },
  {
    categoryId: "subpoena",
    required: [
      {
        field: "subpoena_target",
        label: "Subpoena Target",
        description: "Person or entity to subpoena",
        source: "investigation",
        table: "debtor_assets",
        assetType: "other"
      }
    ],
    recommended: [],
    prerequisites: [],
    decisionPoints: []
  },
  {
    categoryId: "debtor_exam",
    required: [
      {
        field: "debtor_address_line1",
        label: "Debtor Address",
        description: "Address for service of exam notice",
        source: "client_intake",
        table: "cases"
      }
    ],
    recommended: [],
    prerequisites: ["judgment_docketing"],
    decisionPoints: []
  },
  {
    categoryId: "post_judgment_discovery",
    required: [],
    recommended: [],
    prerequisites: [],
    decisionPoints: []
  },
  {
    categoryId: "asset_location_notice",
    required: [
      {
        field: "debtor_address_line1",
        label: "Debtor Address",
        description: "Address for service of notice",
        source: "client_intake",
        table: "cases"
      }
    ],
    recommended: [],
    prerequisites: [],
    decisionPoints: []
  },

  // === COURT ORDERS ===
  {
    categoryId: "turnover_order",
    required: [],
    recommended: [],
    prerequisites: ["debtor_exam"],
    decisionPoints: []
  },
  {
    categoryId: "receivership",
    required: [
      {
        field: "debtor_business_name",
        label: "Business Name",
        description: "Business to place in receivership",
        source: "client_intake",
        table: "cases"
      }
    ],
    recommended: [],
    prerequisites: [],
    decisionPoints: []
  },
  {
    categoryId: "contempt",
    required: [],
    recommended: [],
    prerequisites: ["debtor_exam"],
    decisionPoints: []
  },

  // === ADMINISTRATIVE ===
  {
    categoryId: "judgment_docketing",
    required: [
      {
        field: "court_case_number",
        label: "Court Case Number",
        description: "Original case number",
        source: "court_records",
        table: "cases"
      },
      {
        field: "judgment_county",
        label: "Judgment County",
        description: "County where judgment was entered",
        source: "court_records",
        table: "cases"
      }
    ],
    recommended: [],
    prerequisites: [],
    decisionPoints: []
  },
  {
    categoryId: "foreign_judgment",
    required: [
      {
        field: "judgment_state",
        label: "Original Judgment State",
        description: "State where judgment was originally entered",
        source: "court_records",
        table: "cases"
      }
    ],
    recommended: [],
    prerequisites: [],
    decisionPoints: []
  },
  {
    categoryId: "judgment_renewal",
    required: [
      {
        field: "judgment_date",
        label: "Judgment Date",
        description: "Original judgment date to calculate expiration",
        source: "court_records",
        table: "cases"
      },
      {
        field: "judgment_expires_at",
        label: "Expiration Date",
        description: "When judgment expires",
        source: "court_records",
        table: "cases"
      }
    ],
    recommended: [],
    prerequisites: [],
    decisionPoints: []
  },
  {
    categoryId: "satisfaction_of_judgment",
    required: [],
    recommended: [],
    prerequisites: [],
    decisionPoints: []
  },
  {
    categoryId: "judgment_assignment",
    required: [],
    recommended: [],
    prerequisites: [],
    decisionPoints: []
  },
  {
    categoryId: "judgment_reassignment",
    required: [],
    recommended: [],
    prerequisites: [],
    decisionPoints: []
  },
  {
    categoryId: "transcript_of_judgment",
    required: [
      {
        field: "target_county",
        label: "Target County",
        description: "County to transcript judgment to",
        source: "investigation",
        table: "debtor_assets",
        assetType: "real_estate"
      }
    ],
    recommended: [],
    prerequisites: ["judgment_docketing"],
    decisionPoints: []
  },

  // === COMPLIANCE ===
  {
    categoryId: "exemption_procedures",
    required: [],
    recommended: [],
    prerequisites: [],
    decisionPoints: []
  },
  {
    categoryId: "notice_requirements",
    required: [],
    recommended: [],
    prerequisites: [],
    decisionPoints: []
  },
  {
    categoryId: "employer_compliance",
    required: EMPLOYMENT_FIELDS,
    recommended: [],
    prerequisites: ["wage_garnishment"],
    decisionPoints: []
  },
  {
    categoryId: "sheriff_levy",
    required: [
      {
        field: "debtor_county",
        label: "Debtor County",
        description: "County for sheriff coordination",
        source: "client_intake",
        table: "cases"
      }
    ],
    recommended: [],
    prerequisites: ["judgment_docketing"],
    decisionPoints: []
  }
];

// Helper function to get intelligence requirements for a category
export function getIntelligenceRequirements(categoryId: EnforcementCategoryId): CategoryIntelligence | undefined {
  return intelligenceRequirements.find(req => req.categoryId === categoryId);
}

// Helper to get all fields needed for a category
export function getAllRequiredFields(categoryId: EnforcementCategoryId): IntelligenceField[] {
  const requirements = getIntelligenceRequirements(categoryId);
  return requirements ? [...requirements.required, ...requirements.recommended] : [];
}

// Helper to check if all required fields are present
export function checkRequiredFieldsPresent(
  categoryId: EnforcementCategoryId,
  caseData: Record<string, unknown>,
  assets: Array<{ asset_type: string; [key: string]: unknown }>
): { complete: boolean; missing: IntelligenceField[] } {
  const requirements = getIntelligenceRequirements(categoryId);
  if (!requirements) return { complete: true, missing: [] };

  const missing: IntelligenceField[] = [];

  for (const field of requirements.required) {
    if (field.table === "cases") {
      if (!caseData[field.field]) {
        missing.push(field);
      }
    } else if (field.table === "debtor_assets" && field.assetType) {
      const relevantAssets = assets.filter(a => a.asset_type === field.assetType);
      if (relevantAssets.length === 0 || !relevantAssets.some(a => a[field.field])) {
        missing.push(field);
      }
    }
  }

  return { complete: missing.length === 0, missing };
}

// Data source labels for UI
export const dataSourceLabels: Record<DataSource, { label: string; description: string }> = {
  client_intake: {
    label: "Client Intake",
    description: "Information provided by the creditor/client"
  },
  investigation: {
    label: "Investigation",
    description: "Skip tracing or surveillance findings"
  },
  public_records: {
    label: "Public Records",
    description: "County records, DMV, Secretary of State"
  },
  court_records: {
    label: "Court Records",
    description: "Docket entries, filed documents"
  },
  skip_trace: {
    label: "Skip Trace",
    description: "Professional skip tracing services"
  }
};
