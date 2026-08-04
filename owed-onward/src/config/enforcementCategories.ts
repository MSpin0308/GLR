import {
  Briefcase,
  Building2,
  Home,
  Car,
  FileSearch,
  Gavel,
  FileText,
  Landmark,
  Users,
  Truck,
  Clock,
  Scale,
  ClipboardList,
  Send,
  UserCheck,
  Globe,
  RefreshCw,
  CheckCircle,
  Building,
  Warehouse,
  Key,
  AlertTriangle,
  Bell,
  ShieldCheck,
  Repeat,
  MapPin,
  LucideIcon
} from "lucide-react";

export type EnforcementCategoryId =
  // Collection Actions (Asset-Based)
  | "wage_garnishment"
  | "bank_levy"
  | "earnings_withholding"
  | "non_earnings_garnishment"
  | "till_tap"
  | "keeper_levy"
  | "safe_deposit_box"
  | "vehicle_levy"
  | "property_seizure"
  | "business_asset_seizure"
  | "third_party_levy"
  // Liens
  | "real_estate_lien"
  | "ucc_lien"
  // Discovery/Examination
  | "debtor_interrogatories"
  | "subpoena"
  | "debtor_exam"
  | "post_judgment_discovery"
  | "asset_location_notice"
  // Court Orders
  | "turnover_order"
  | "receivership"
  | "contempt"
  // Administrative
  | "judgment_docketing"
  | "foreign_judgment"
  | "judgment_renewal"
  | "satisfaction_of_judgment"
  | "judgment_assignment"
  | "judgment_reassignment"
  | "transcript_of_judgment"
  // Compliance/Enforcement
  | "exemption_procedures"
  | "notice_requirements"
  | "employer_compliance"
  | "sheriff_levy";

export type EnforcementGroup =
  | "collection"
  | "liens"
  | "discovery"
  | "court_orders"
  | "administrative"
  | "compliance";

export type IntelRequirement =
  | "employment"
  | "bank"
  | "property"
  | "vehicle"
  | "business"
  | "none";

export type CategoryStatus = "ready" | "needs_intel" | "available" | "blocked";

export interface EnforcementCategory {
  id: EnforcementCategoryId;
  title: string;
  description: string;
  icon: LucideIcon;
  group: EnforcementGroup;
  requiresIntel: IntelRequirement[];
  prerequisite?: EnforcementCategoryId[];
  defaultSteps: string[];
  tags?: string[];
}

export const enforcementGroups: Record<EnforcementGroup, { label: string; description: string }> = {
  collection: {
    label: "Collection Actions",
    description: "Asset-based enforcement actions to collect funds"
  },
  liens: {
    label: "Liens",
    description: "Secure judgment against property"
  },
  discovery: {
    label: "Discovery & Examination",
    description: "Locate and identify debtor assets"
  },
  court_orders: {
    label: "Court Orders",
    description: "Obtain court orders to compel compliance"
  },
  administrative: {
    label: "Administrative",
    description: "Judgment management and maintenance"
  },
  compliance: {
    label: "Compliance & Enforcement",
    description: "Ensure compliance with existing orders"
  }
};

export const enforcementCategories: EnforcementCategory[] = [
  // ==================== COLLECTION ACTIONS ====================
  {
    id: "wage_garnishment",
    title: "Wage Garnishment",
    description: "Garnish debtor's wages through employer",
    icon: Briefcase,
    group: "collection",
    requiresIntel: ["employment"],
    defaultSteps: [
      "Verify employment status",
      "Generate Writ of Garnishment",
      "Serve employer",
      "Monitor payments",
      "Track disposable earnings"
    ],
    tags: ["earnings", "employer", "periodic_payments"]
  },
  {
    id: "bank_levy",
    title: "Bank Levy",
    description: "Freeze and levy bank account funds",
    icon: Building2,
    group: "collection",
    requiresIntel: ["bank"],
    defaultSteps: [
      "Verify bank account",
      "Generate Writ of Execution",
      "Serve bank/garnishee",
      "Wait for bank response",
      "Process levy"
    ],
    tags: ["financial_institution", "account_freeze", "lump_sum"]
  },
  {
    id: "earnings_withholding",
    title: "Earnings Withholding Order",
    description: "Continuous withholding from wages",
    icon: Briefcase,
    group: "collection",
    requiresIntel: ["employment"],
    defaultSteps: [
      "Verify current employment",
      "Generate Earnings Withholding Order",
      "Serve employer",
      "Monitor compliance"
    ],
    tags: ["earnings", "continuous", "employer"]
  },
  {
    id: "non_earnings_garnishment",
    title: "Non-Earnings Garnishment",
    description: "Garnish non-wage income sources",
    icon: FileText,
    group: "collection",
    requiresIntel: ["none"],
    defaultSteps: [
      "Identify non-wage income",
      "Generate garnishment papers",
      "Serve third party",
      "Collect funds"
    ],
    tags: ["rental_income", "commissions", "dividends", "third_party"]
  },
  {
    id: "till_tap",
    title: "Till Tap",
    description: "Cash register levy at debtor's business",
    icon: Warehouse,
    group: "collection",
    requiresIntel: ["business"],
    defaultSteps: [
      "Verify business location",
      "Coordinate with sheriff",
      "Execute till tap",
      "Collect cash on hand"
    ],
    tags: ["cash_business", "retail", "immediate_collection"]
  },
  {
    id: "keeper_levy",
    title: "Keeper Levy",
    description: "Install keeper at debtor's business",
    icon: ShieldCheck,
    group: "collection",
    requiresIntel: ["business"],
    defaultSteps: [
      "Verify business operation",
      "File for keeper levy",
      "Sheriff installs keeper",
      "Monitor collections",
      "Close out keeper"
    ],
    tags: ["business", "ongoing", "cash_flow"]
  },
  {
    id: "safe_deposit_box",
    title: "Safe Deposit Box Levy",
    description: "Levy contents of safe deposit box",
    icon: Key,
    group: "collection",
    requiresIntel: ["bank"],
    defaultSteps: [
      "Identify safe deposit box",
      "Generate levy papers",
      "Serve bank",
      "Schedule box opening",
      "Inventory contents"
    ],
    tags: ["bank", "valuables", "secured_storage"]
  },
  {
    id: "vehicle_levy",
    title: "Vehicle Levy",
    description: "Seize and sell debtor's vehicle",
    icon: Car,
    group: "collection",
    requiresIntel: ["vehicle"],
    defaultSteps: [
      "Verify vehicle ownership",
      "Check for liens",
      "Generate Writ of Execution",
      "Coordinate with sheriff",
      "Arrange auction/sale"
    ],
    tags: ["titled_property", "dmv", "auction"]
  },
  {
    id: "property_seizure",
    title: "Personal Property Seizure",
    description: "Seize non-exempt personal property",
    icon: Truck,
    group: "collection",
    requiresIntel: ["none"],
    defaultSteps: [
      "Identify non-exempt property",
      "Generate Writ of Execution",
      "Coordinate with sheriff",
      "Execute seizure",
      "Arrange sale"
    ],
    tags: ["tangible_property", "sheriff", "auction"]
  },
  {
    id: "business_asset_seizure",
    title: "Business Asset Seizure",
    description: "Seize business equipment and inventory",
    icon: Building,
    group: "collection",
    requiresIntel: ["business"],
    defaultSteps: [
      "Identify business assets",
      "Check for security interests",
      "Generate levy papers",
      "Coordinate seizure",
      "Arrange sale"
    ],
    tags: ["equipment", "inventory", "commercial"]
  },
  {
    id: "third_party_levy",
    title: "Third-Party Levy",
    description: "Levy debts owed to debtor by third parties",
    icon: Users,
    group: "collection",
    requiresIntel: ["none"],
    defaultSteps: [
      "Identify third-party debtors",
      "Generate garnishment papers",
      "Serve third party",
      "Collect payments"
    ],
    tags: ["tenants", "vendors", "accounts_receivable"]
  },

  // ==================== LIENS ====================
  {
    id: "real_estate_lien",
    title: "Real Estate Lien",
    description: "Place judgment lien on real property",
    icon: Home,
    group: "liens",
    requiresIntel: ["property"],
    prerequisite: ["judgment_docketing"],
    defaultSteps: [
      "Verify property ownership",
      "Prepare abstract/transcript",
      "Record with county recorder",
      "Monitor property transfers"
    ],
    tags: ["real_property", "recording", "priority"]
  },
  {
    id: "ucc_lien",
    title: "UCC Lien",
    description: "File UCC financing statement on personal property",
    icon: FileText,
    group: "liens",
    requiresIntel: ["business"],
    defaultSteps: [
      "Identify assets to lien",
      "Prepare UCC-1 filing",
      "File with Secretary of State",
      "Monitor for renewals"
    ],
    tags: ["personal_property", "security_interest", "sos_filing"]
  },

  // ==================== DISCOVERY/EXAMINATION ====================
  {
    id: "debtor_interrogatories",
    title: "Debtor Interrogatories",
    description: "Written questions to debtor about assets",
    icon: ClipboardList,
    group: "discovery",
    requiresIntel: ["none"],
    defaultSteps: [
      "Prepare interrogatories",
      "Serve on debtor",
      "Track response deadline",
      "Review responses",
      "Follow up on assets"
    ],
    tags: ["written_discovery", "asset_disclosure"]
  },
  {
    id: "subpoena",
    title: "Subpoena",
    description: "Subpoena records from third parties",
    icon: Send,
    group: "discovery",
    requiresIntel: ["none"],
    defaultSteps: [
      "Identify targets",
      "Prepare subpoena",
      "Serve subpoena",
      "Review documents",
      "Identify assets"
    ],
    tags: ["third_party_records", "bank_records", "employer_records"]
  },
  {
    id: "debtor_exam",
    title: "Debtor Examination",
    description: "Proceedings supplemental / debtor exam",
    icon: Scale,
    group: "discovery",
    requiresIntel: ["none"],
    defaultSteps: [
      "File motion/application",
      "Get court date",
      "Serve debtor",
      "Conduct examination",
      "Identify assets"
    ],
    tags: ["oral_examination", "court_appearance", "contempt_risk"]
  },
  {
    id: "post_judgment_discovery",
    title: "Post-Judgment Discovery",
    description: "General discovery procedures",
    icon: FileSearch,
    group: "discovery",
    requiresIntel: ["none"],
    defaultSteps: [
      "Determine discovery needs",
      "Prepare discovery requests",
      "Serve on parties",
      "Analyze responses"
    ],
    tags: ["requests_for_production", "admissions"]
  },
  {
    id: "asset_location_notice",
    title: "Asset Location Notice",
    description: "Compliance notice to identify assets",
    icon: MapPin,
    group: "discovery",
    requiresIntel: ["none"],
    defaultSteps: [
      "Prepare notice",
      "Serve on debtor",
      "Track response",
      "Follow up"
    ],
    tags: ["compliance", "disclosure_requirement"]
  },

  // ==================== COURT ORDERS ====================
  {
    id: "turnover_order",
    title: "Turnover Order",
    description: "Court order to turn over non-exempt assets",
    icon: Gavel,
    group: "court_orders",
    requiresIntel: ["none"],
    defaultSteps: [
      "File motion for turnover",
      "Serve debtor",
      "Attend hearing",
      "Obtain order",
      "Execute turnover"
    ],
    tags: ["court_order", "non_exempt_assets"]
  },
  {
    id: "receivership",
    title: "Receivership",
    description: "Appoint receiver to collect assets",
    icon: UserCheck,
    group: "court_orders",
    requiresIntel: ["business"],
    defaultSteps: [
      "File motion for receiver",
      "Identify receiver candidate",
      "Attend hearing",
      "Monitor receiver activities"
    ],
    tags: ["business", "complex_assets", "court_supervision"]
  },
  {
    id: "contempt",
    title: "Contempt Sanctions",
    description: "Motion for contempt for non-compliance",
    icon: AlertTriangle,
    group: "court_orders",
    requiresIntel: ["none"],
    defaultSteps: [
      "Document non-compliance",
      "File contempt motion",
      "Serve debtor",
      "Attend hearing",
      "Obtain sanctions"
    ],
    tags: ["sanctions", "jail", "fines", "compliance"]
  },

  // ==================== ADMINISTRATIVE ====================
  {
    id: "judgment_docketing",
    title: "Judgment Docketing",
    description: "Docket judgment with court/county",
    icon: Landmark,
    group: "administrative",
    requiresIntel: ["none"],
    defaultSteps: [
      "Obtain certified copy",
      "Prepare docketing request",
      "File with court/county",
      "Confirm docketing"
    ],
    tags: ["lien_creation", "county_filing"]
  },
  {
    id: "foreign_judgment",
    title: "Foreign Judgment Domestication",
    description: "Domesticate out-of-state judgment",
    icon: Globe,
    group: "administrative",
    requiresIntel: ["none"],
    defaultSteps: [
      "Obtain authenticated copy",
      "File foreign judgment",
      "Serve notice on debtor",
      "Wait appeal period",
      "Proceed with enforcement"
    ],
    tags: ["sister_state", "uccjea", "full_faith_credit"]
  },
  {
    id: "judgment_renewal",
    title: "Judgment Renewal",
    description: "Renew judgment before expiration",
    icon: RefreshCw,
    group: "administrative",
    requiresIntel: ["none"],
    defaultSteps: [
      "Check expiration date",
      "Prepare renewal documents",
      "File before deadline",
      "Confirm renewal"
    ],
    tags: ["expiration", "statute_of_limitations"]
  },
  {
    id: "satisfaction_of_judgment",
    title: "Satisfaction of Judgment",
    description: "File satisfaction after full payment",
    icon: CheckCircle,
    group: "administrative",
    requiresIntel: ["none"],
    defaultSteps: [
      "Verify full payment",
      "Prepare satisfaction",
      "File with court",
      "Record if lien filed"
    ],
    tags: ["release", "payment_complete"]
  },
  {
    id: "judgment_assignment",
    title: "Judgment Assignment",
    description: "Assign judgment to another party",
    icon: Repeat,
    group: "administrative",
    requiresIntel: ["none"],
    defaultSteps: [
      "Prepare assignment",
      "Execute assignment",
      "File with court",
      "Notify debtor"
    ],
    tags: ["transfer", "sale_of_judgment"]
  },
  {
    id: "judgment_reassignment",
    title: "Judgment Reassignment",
    description: "Reassign judgment back to original creditor",
    icon: Repeat,
    group: "administrative",
    requiresIntel: ["none"],
    defaultSteps: [
      "Prepare reassignment",
      "Execute documents",
      "File with court",
      "Notify parties"
    ],
    tags: ["transfer_back", "return_of_judgment"]
  },
  {
    id: "transcript_of_judgment",
    title: "Transcript of Judgment",
    description: "Issue transcript to other counties",
    icon: FileText,
    group: "administrative",
    requiresIntel: ["property"],
    defaultSteps: [
      "Obtain transcript",
      "File in target county",
      "Confirm recording"
    ],
    tags: ["multi_county", "lien_expansion"]
  },

  // ==================== COMPLIANCE/ENFORCEMENT ====================
  {
    id: "exemption_procedures",
    title: "Exemption Procedures",
    description: "Handle debtor exemption claims",
    icon: Scale,
    group: "compliance",
    requiresIntel: ["none"],
    defaultSteps: [
      "Receive exemption claim",
      "Review validity",
      "File objection if warranted",
      "Attend hearing",
      "Process outcome"
    ],
    tags: ["debtor_rights", "hearing", "objection"]
  },
  {
    id: "notice_requirements",
    title: "Notice Requirements",
    description: "Serve required statutory notices",
    icon: Bell,
    group: "compliance",
    requiresIntel: ["none"],
    defaultSteps: [
      "Identify required notices",
      "Prepare notices",
      "Serve properly",
      "Document service"
    ],
    tags: ["statutory", "due_process", "timing"]
  },
  {
    id: "employer_compliance",
    title: "Employer Compliance",
    description: "Enforce employer garnishment compliance",
    icon: ShieldCheck,
    group: "compliance",
    requiresIntel: ["employment"],
    prerequisite: ["wage_garnishment"],
    defaultSteps: [
      "Monitor payments",
      "Identify non-compliance",
      "Send demand letter",
      "File motion if needed",
      "Seek employer liability"
    ],
    tags: ["garnishment", "employer_liability"]
  },
  {
    id: "sheriff_levy",
    title: "Sheriff Levy Coordination",
    description: "Coordinate levy execution with sheriff",
    icon: Truck,
    group: "compliance",
    requiresIntel: ["none"],
    defaultSteps: [
      "Prepare levy instructions",
      "Submit to sheriff",
      "Pay fees",
      "Track execution",
      "Process results"
    ],
    tags: ["execution", "personal_property", "sheriff_fees"]
  }
];

export function getCategoryById(id: EnforcementCategoryId): EnforcementCategory | undefined {
  return enforcementCategories.find(c => c.id === id);
}

export function getCategoriesByGroup(group: EnforcementGroup): EnforcementCategory[] {
  return enforcementCategories.filter(c => c.group === group);
}

export function getGroupedCategories(): Record<EnforcementGroup, EnforcementCategory[]> {
  return {
    collection: getCategoriesByGroup("collection"),
    liens: getCategoriesByGroup("liens"),
    discovery: getCategoriesByGroup("discovery"),
    court_orders: getCategoriesByGroup("court_orders"),
    administrative: getCategoriesByGroup("administrative"),
    compliance: getCategoriesByGroup("compliance")
  };
}
