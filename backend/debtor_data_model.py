# GLRS Master Debtor Data Model v2
# 100 enforcement fields + 79 OSINT fields + per-field source/confidence tracking
# Each field maps to which enforcement methods it enables

DEBTOR_DATA_FIELDS = {
    # ===== I. CORE IDENTIFICATION =====
    "full_legal_name": {"category": "core_id", "label": "Full Legal Name", "required_for": ["all"], "priority": "critical", "intake_layer": 1},
    "known_aliases": {"category": "core_id", "label": "Known Aliases / DBAs", "required_for": ["alter_ego_discovery", "successor_liability_discovery"], "priority": "high", "intake_layer": 1},
    "date_of_birth": {"category": "core_id", "label": "Date of Birth", "required_for": ["bank_levy", "wage_garnishment", "debtor_examination"], "priority": "high", "intake_layer": 3},
    "ssn_full": {"category": "core_id", "label": "SSN (Full)", "required_for": ["bank_levy", "state_tax_intercept", "wage_garnishment"], "priority": "high", "tier": 0, "pii_level": "restricted", "intake_layer": 3},
    "ssn_last4": {"category": "core_id", "label": "SSN (Last 4)", "required_for": ["identity_verification"], "priority": "medium", "tier": 1, "intake_layer": 3},
    "drivers_license": {"category": "core_id", "label": "Driver's License #", "required_for": ["vehicle_seizure", "identity_verification"], "priority": "medium", "intake_layer": 3},
    "government_id_type": {"category": "core_id", "label": "Government ID Type", "required_for": [], "priority": "low", "intake_layer": 3},
    "judgment_case_number": {"category": "core_id", "label": "Judgment Case Number", "required_for": ["all"], "priority": "critical", "intake_layer": 1},
    "court_name": {"category": "core_id", "label": "Court Name", "required_for": ["all"], "priority": "critical", "intake_layer": 1},
    "judgment_date": {"category": "core_id", "label": "Judgment Date", "required_for": ["all", "judgment_renewal"], "priority": "critical", "intake_layer": 1},
    "judgment_amount": {"category": "core_id", "label": "Judgment Amount", "required_for": ["all"], "priority": "critical", "intake_layer": 1},
    "current_balance": {"category": "core_id", "label": "Current Balance Owed", "required_for": ["all"], "priority": "critical", "intake_layer": 1},
    "judgment_status": {"category": "core_id", "label": "Judgment Status", "required_for": ["all"], "priority": "critical", "intake_layer": 1},

    # ===== II. ADDRESS & LOCATION =====
    "current_address": {"category": "address", "label": "Current Physical Address", "required_for": ["writ_of_execution", "debtor_examination", "personal_property_levy"], "priority": "critical", "intake_layer": 1},
    "prior_addresses": {"category": "address", "label": "Prior Addresses", "required_for": ["skip_tracing_court"], "priority": "medium", "intake_layer": 3},
    "mailing_address": {"category": "address", "label": "Mailing Address", "required_for": ["debtor_notice_letters"], "priority": "high", "intake_layer": 2},
    "county_of_residence": {"category": "address", "label": "County of Residence", "required_for": ["writ_of_execution", "judgment_lien_real_property"], "priority": "high", "intake_layer": 1},
    "state_of_residence": {"category": "address", "label": "State of Residence", "required_for": ["judgment_domestication"], "priority": "high", "intake_layer": 1},

    # ===== III. EMPLOYMENT & INCOME =====
    "employer_name": {"category": "employment", "label": "Employer Name", "required_for": ["wage_garnishment"], "priority": "critical", "intake_layer": 2, "unlock_path": "income"},
    "employer_address": {"category": "employment", "label": "Employer Address", "required_for": ["wage_garnishment"], "priority": "critical", "intake_layer": 2, "unlock_path": "income"},
    "employer_phone": {"category": "employment", "label": "Employer Phone", "required_for": ["wage_garnishment"], "priority": "high", "intake_layer": 2},
    "job_title": {"category": "employment", "label": "Job Title / Occupation", "required_for": [], "priority": "low", "intake_layer": 2},
    "employment_type": {"category": "employment", "label": "Employment Type (W2/1099/Cash)", "required_for": ["wage_garnishment", "earnings_garnishment_1099"], "priority": "high", "intake_layer": 2},
    "pay_frequency": {"category": "employment", "label": "Pay Frequency", "required_for": ["wage_garnishment"], "priority": "medium", "intake_layer": 2},
    "estimated_income": {"category": "employment", "label": "Estimated Income", "required_for": ["wage_garnishment"], "priority": "medium", "intake_layer": 2},
    "secondary_employment": {"category": "employment", "label": "Secondary Employment", "required_for": ["wage_garnishment"], "priority": "medium", "intake_layer": 2},
    "past_employers": {"category": "employment", "label": "Past Employers", "required_for": [], "priority": "low", "intake_layer": 3},
    "union_membership": {"category": "employment", "label": "Union Membership", "required_for": [], "priority": "low", "intake_layer": 3},
    "military_status": {"category": "employment", "label": "Military Status (SCRA)", "required_for": ["all"], "priority": "critical", "intake_layer": 1, "note": "SCRA check required before ANY enforcement"},

    # ===== IV. BUSINESS INFORMATION =====
    "business_legal_name": {"category": "business", "label": "Business Legal Name", "required_for": ["ucc1_filing", "charging_order", "accounts_receivable_garnishment"], "priority": "high", "intake_layer": 2, "unlock_path": "business"},
    "business_dbas": {"category": "business", "label": "Business DBAs", "required_for": ["ucc1_filing"], "priority": "medium", "intake_layer": 2},
    "entity_type": {"category": "business", "label": "Entity Type (LLC/Corp/etc)", "required_for": ["charging_order", "alter_ego_discovery"], "priority": "high", "intake_layer": 2},
    "state_of_formation": {"category": "business", "label": "State of Formation", "required_for": ["ucc1_filing"], "priority": "medium", "intake_layer": 2},
    "sos_id_number": {"category": "business", "label": "Secretary of State ID", "required_for": ["ucc1_filing"], "priority": "medium", "intake_layer": 2},
    "ein": {"category": "business", "label": "EIN", "required_for": ["accounts_receivable_garnishment"], "priority": "medium", "tier": 0, "intake_layer": 2},
    "business_address": {"category": "business", "label": "Business Address", "required_for": ["till_tap", "keeper_levy"], "priority": "high", "intake_layer": 2},
    "registered_agent": {"category": "business", "label": "Registered Agent", "required_for": ["service_of_process"], "priority": "medium", "intake_layer": 2},
    "officers_members": {"category": "business", "label": "Officers / Members / Partners", "required_for": ["alter_ego_discovery", "charging_order"], "priority": "high", "intake_layer": 2},
    "ownership_percentages": {"category": "business", "label": "Ownership Percentages", "required_for": ["charging_order"], "priority": "medium", "intake_layer": 2},
    "business_phone": {"category": "business", "label": "Business Phone", "required_for": [], "priority": "medium", "intake_layer": 2},
    "business_email": {"category": "business", "label": "Business Email", "required_for": [], "priority": "medium", "intake_layer": 2},
    "business_website": {"category": "business", "label": "Website / Online Presence", "required_for": [], "priority": "low", "intake_layer": 2},
    "business_licenses": {"category": "business", "label": "Business Licenses", "required_for": ["franchise_license_pressure", "liquor_license_pressure"], "priority": "medium", "intake_layer": 2, "unlock_path": "administrative"},
    "franchise_licenses": {"category": "business", "label": "Franchise/Professional Licenses", "required_for": ["professional_license_enforcement", "contractor_license_interference"], "priority": "medium", "intake_layer": 2, "unlock_path": "administrative"},

    # ===== V. BANKING & FINANCIAL =====
    "bank_name": {"category": "banking", "label": "Bank Name", "required_for": ["bank_levy"], "priority": "critical", "intake_layer": 2, "unlock_path": "banking"},
    "bank_branch": {"category": "banking", "label": "Bank Branch Location", "required_for": ["bank_levy"], "priority": "high", "intake_layer": 2},
    "account_type": {"category": "banking", "label": "Account Type", "required_for": ["bank_levy"], "priority": "medium", "intake_layer": 2},
    "partial_account_number": {"category": "banking", "label": "Partial Account Number", "required_for": ["bank_levy"], "priority": "medium", "tier": 0, "pii_level": "restricted", "intake_layer": 2},
    "payment_processors": {"category": "banking", "label": "Payment Processors (Stripe/PayPal)", "required_for": ["subpoena_payment_processors"], "priority": "medium", "intake_layer": 2},
    "safe_deposit_box": {"category": "banking", "label": "Safe Deposit Box", "required_for": ["safe_deposit_box_levy"], "priority": "medium", "intake_layer": 2},
    "cryptocurrency_use": {"category": "banking", "label": "Cryptocurrency Use", "required_for": [], "priority": "low", "intake_layer": 3},

    # ===== VI. ASSETS - PERSONAL =====
    "vehicles": {"category": "personal_assets", "label": "Vehicles (Year/Make/Model/VIN)", "required_for": ["vehicle_seizure"], "priority": "high", "intake_layer": 2, "unlock_path": "asset"},
    "boats_rvs": {"category": "personal_assets", "label": "Boats / RVs / Trailers", "required_for": ["boat_rv_seizure"], "priority": "medium", "intake_layer": 2},
    "equipment": {"category": "personal_assets", "label": "Equipment / Machinery", "required_for": ["personal_property_levy", "writ_of_execution"], "priority": "medium", "intake_layer": 2},
    "storage_units": {"category": "personal_assets", "label": "Storage Units", "required_for": ["personal_property_levy"], "priority": "low", "intake_layer": 3},
    "firearms": {"category": "personal_assets", "label": "Firearms (where discoverable)", "required_for": [], "priority": "low", "intake_layer": 3},

    # ===== VII. ASSETS - REAL PROPERTY =====
    "property_address": {"category": "real_property", "label": "Property Address", "required_for": ["judgment_lien_real_property", "forced_sale"], "priority": "high", "intake_layer": 2, "unlock_path": "property"},
    "property_apn": {"category": "real_property", "label": "APN / Parcel Number", "required_for": ["judgment_lien_real_property"], "priority": "medium", "intake_layer": 2},
    "property_value": {"category": "real_property", "label": "Estimated Property Value", "required_for": ["forced_sale"], "priority": "medium", "intake_layer": 2},
    "mortgage_holder": {"category": "real_property", "label": "Mortgage Holder", "required_for": ["forced_sale"], "priority": "medium", "intake_layer": 2},
    "equity_estimate": {"category": "real_property", "label": "Equity Estimate", "required_for": ["forced_sale", "equity_capture"], "priority": "high", "intake_layer": 2},
    "rental_income": {"category": "real_property", "label": "Rental Income Amount", "required_for": ["rent_garnishment"], "priority": "medium", "intake_layer": 2},
    "tenants_property_manager": {"category": "real_property", "label": "Tenants / Property Manager", "required_for": ["rent_garnishment"], "priority": "medium", "intake_layer": 2},

    # ===== VIII. INCOME STREAMS =====
    "accounts_receivable": {"category": "income_streams", "label": "Accounts Receivable", "required_for": ["accounts_receivable_garnishment"], "priority": "medium", "intake_layer": 2},
    "contractual_income": {"category": "income_streams", "label": "Contractual Income", "required_for": ["assignment_orders"], "priority": "medium", "intake_layer": 2},
    "royalties": {"category": "income_streams", "label": "Royalties", "required_for": ["royalty_garnishment"], "priority": "low", "intake_layer": 3},
    "commissions": {"category": "income_streams", "label": "Commissions", "required_for": ["commission_garnishment"], "priority": "medium", "intake_layer": 2},
    "settlement_proceeds": {"category": "income_streams", "label": "Settlement Proceeds", "required_for": ["settlement_proceeds_intercept"], "priority": "medium", "intake_layer": 3},
    "trusts_estates": {"category": "income_streams", "label": "Trusts / Estates", "required_for": ["turnover_order"], "priority": "medium", "intake_layer": 3},
    "inheritance_rights": {"category": "income_streams", "label": "Inheritance Rights", "required_for": ["turnover_order"], "priority": "low", "intake_layer": 3},

    # ===== IX. LEGAL STATUS =====
    "other_judgments": {"category": "legal", "label": "Other Judgments", "required_for": ["parallel_enforcement"], "priority": "medium", "intake_layer": 4},
    "liens_against_debtor": {"category": "legal", "label": "Liens Filed Against Debtor", "required_for": ["abstract_of_judgment"], "priority": "medium", "intake_layer": 4},
    "bankruptcy_history": {"category": "legal", "label": "Bankruptcy History", "required_for": ["all"], "priority": "critical", "intake_layer": 1},
    "pending_lawsuits": {"category": "legal", "label": "Pending Lawsuits", "required_for": [], "priority": "low", "intake_layer": 4},
    "attorney_representation": {"category": "legal", "label": "Attorney Representation", "required_for": [], "priority": "medium", "intake_layer": 4},
    "divorce_family_court": {"category": "legal", "label": "Divorce / Family Court Matters", "required_for": [], "priority": "medium", "intake_layer": 3},
    "child_support_obligations": {"category": "legal", "label": "Child Support Obligations", "required_for": ["wage_garnishment"], "priority": "high", "intake_layer": 3, "note": "Child support takes priority over judgment garnishment"},
    "probation_parole_status": {"category": "legal", "label": "Probation / Parole Status", "required_for": [], "priority": "low", "intake_layer": 3},

    # ===== X. COMPLIANCE & ENFORCEMENT HISTORY =====
    "prior_garnishments": {"category": "compliance", "label": "Prior Garnishments", "required_for": ["wage_garnishment"], "priority": "medium", "intake_layer": 4},
    "prior_levies": {"category": "compliance", "label": "Prior Levies", "required_for": ["bank_levy"], "priority": "medium", "intake_layer": 4},
    "history_of_noncompliance": {"category": "compliance", "label": "History of Non-Compliance", "required_for": ["civil_contempt", "motion_to_compel"], "priority": "high", "intake_layer": 4},
    "known_exemptions": {"category": "compliance", "label": "Known Exemptions Claimed", "required_for": ["wage_garnishment", "bank_levy"], "priority": "medium", "intake_layer": 4},
    "objections_filed": {"category": "compliance", "label": "Objections Filed", "required_for": [], "priority": "medium", "intake_layer": 4},
    "prior_enforcement_attempts": {"category": "compliance", "label": "Prior Enforcement Attempts", "required_for": [], "priority": "medium", "intake_layer": 4},

    # ===== XI. STRATEGIC INTELLIGENCE =====
    "has_paid_before": {"category": "strategic", "label": "Has Debtor Paid Previously?", "required_for": [], "priority": "medium", "intake_layer": 4},
    "threatened_bankruptcy": {"category": "strategic", "label": "Has Debtor Threatened Bankruptcy?", "required_for": [], "priority": "high", "intake_layer": 4},
    "debtor_hostility_level": {"category": "strategic", "label": "Debtor Hostility Level", "required_for": [], "priority": "medium", "intake_layer": 4},
    "recently_moved": {"category": "strategic", "label": "Has Debtor Moved Recently?", "required_for": [], "priority": "medium", "intake_layer": 4},
    "operating_same_business": {"category": "strategic", "label": "Is Debtor Operating Same Business?", "required_for": [], "priority": "medium", "intake_layer": 4},

    # ===== XII. META / SYSTEM =====
    "data_confidence": {"category": "meta", "label": "Data Confidence Level", "required_for": [], "priority": "system"},
    "source_of_info": {"category": "meta", "label": "Source of Information", "required_for": [], "priority": "system"},
    "last_verified_date": {"category": "meta", "label": "Last Verified Date", "required_for": [], "priority": "system"},
    "enforcement_readiness_score": {"category": "meta", "label": "Enforcement Readiness Score", "required_for": [], "priority": "system"},
    "missing_critical_fields": {"category": "meta", "label": "Missing Critical Fields", "required_for": [], "priority": "system"},
}

CATEGORIES = {
    "core_id": "Core Identification",
    "address": "Address & Location",
    "employment": "Employment & Income",
    "business": "Business Information",
    "banking": "Banking & Financial",
    "personal_assets": "Personal Property Assets",
    "real_property": "Real Property",
    "income_streams": "Income Streams & Third Parties",
    "legal": "Legal & Structural",
    "compliance": "Compliance & Enforcement History",
    "strategic": "Strategic Intelligence",
    "meta": "System / Meta Fields",
}

# Intake layers (from ChatGPT architecture)
INTAKE_LAYERS = {
    1: {"name": "Minimum to Open Case", "description": "Required to create a case", "required": True},
    2: {"name": "Enforcement Unlock Fields", "description": "Determines which enforcement paths are available", "required": False},
    3: {"name": "Discovery Prep", "description": "Helps OSINT and court discovery be more effective", "required": False},
    4: {"name": "Strategic Intelligence", "description": "Influences escalation logic and resistance scoring", "required": False},
}

# Enforcement unlock paths — what category of enforcement becomes available when these fields are known
UNLOCK_PATHS = {
    "income": {"fields": ["employer_name", "employer_address"], "enables": "Income & Cash Flow Seizure (wage garnishment, earnings garnishment)",
               "methods": ["wage_garnishment", "earnings_garnishment_1099"]},
    "banking": {"fields": ["bank_name"], "enables": "Bank Garnishment & Levy (immediate fund recovery)",
                "methods": ["bank_levy", "repeated_bank_levy", "safe_deposit_box_levy"]},
    "property": {"fields": ["property_address"], "enables": "Real Estate Liens & Forced Sale",
                 "methods": ["abstract_of_judgment", "judgment_lien_real_property", "forced_sale", "equity_capture"]},
    "business": {"fields": ["business_legal_name"], "enables": "Business Pressure Tools (charging orders, UCC liens)",
                 "methods": ["ucc1_filing", "charging_order", "accounts_receivable_garnishment", "till_tap"]},
    "asset": {"fields": ["vehicles"], "enables": "Personal Property Seizure (vehicles, equipment)",
              "methods": ["vehicle_seizure", "personal_property_levy", "boat_rv_seizure"]},
    "administrative": {"fields": ["business_licenses", "franchise_licenses"], "enables": "Administrative & License Pressure",
                       "methods": ["professional_license_enforcement", "contractor_license_interference", "liquor_license_pressure"]},
}

# ============================================================
# OSINT INTELLIGENCE FIELDS (79 fields)
# These are the signals agents search for to fill enforcement gaps
# ============================================================

OSINT_FIELDS = {
    # I. Digital & Online Footprint
    "known_email_addresses": {"category": "digital", "label": "Known Email Addresses", "fills": ["identity_verification"], "osint_source": "social_media_search"},
    "username_handles": {"category": "digital", "label": "Username Handles", "fills": ["identity_verification"], "osint_source": "cross_platform_search"},
    "facebook_profile": {"category": "digital", "label": "Facebook Profile", "fills": ["current_address", "employer_name", "vehicles"], "osint_source": "social_media"},
    "linkedin_profile": {"category": "digital", "label": "LinkedIn Profile", "fills": ["employer_name", "job_title", "business_legal_name"], "osint_source": "social_media"},
    "instagram_profile": {"category": "digital", "label": "Instagram Profile", "fills": ["current_address", "vehicles"], "osint_source": "social_media"},
    "twitter_profile": {"category": "digital", "label": "X / Twitter Profile", "fills": ["business_legal_name"], "osint_source": "social_media"},
    "tiktok_profile": {"category": "digital", "label": "TikTok Profile", "fills": ["current_address", "employer_name"], "osint_source": "social_media"},
    "profile_photos": {"category": "digital", "label": "Profile Photos", "fills": ["identity_verification"], "osint_source": "facial_matching"},
    "employment_listed_online": {"category": "digital", "label": "Employment History Online", "fills": ["employer_name", "past_employers"], "osint_source": "linkedin_search"},
    "education_history": {"category": "digital", "label": "Education History", "fills": [], "osint_source": "linkedin_search"},
    "public_posts_employment": {"category": "digital", "label": "Posts Indicating Employment", "fills": ["employer_name"], "osint_source": "social_media"},
    "public_posts_business": {"category": "digital", "label": "Posts Indicating Business", "fills": ["business_legal_name"], "osint_source": "social_media"},
    "public_posts_relocation": {"category": "digital", "label": "Posts Indicating Relocation", "fills": ["current_address"], "osint_source": "social_media"},
    "public_posts_assets": {"category": "digital", "label": "Posts Indicating Asset Purchases", "fills": ["vehicles", "property_address"], "osint_source": "social_media"},
    "business_pages_admin": {"category": "digital", "label": "Business Pages / Admin Roles", "fills": ["business_legal_name", "officers_members"], "osint_source": "social_media"},
    "marketplace_activity": {"category": "digital", "label": "Marketplace Activity", "fills": ["current_address"], "osint_source": "facebook_marketplace"},

    # II. Phone & Communication
    "known_phone_numbers": {"category": "phone", "label": "Known Phone Numbers", "fills": ["identity_verification"], "osint_source": "public_records"},
    "phone_number_type": {"category": "phone", "label": "Number Type (Mobile/Landline/VoIP)", "fills": [], "osint_source": "carrier_lookup"},
    "call_listing_websites": {"category": "phone", "label": "Call Listing Websites", "fills": ["current_address"], "osint_source": "whitepages"},
    "contact_info_in_ads": {"category": "phone", "label": "Contact Info in Ads/Listings", "fills": ["business_address", "business_phone"], "osint_source": "classifieds"},

    # III. Associates & Relationships
    "spouse_name": {"category": "relationships", "label": "Spouse / Partner Name", "fills": ["property_address"], "osint_source": "public_records"},
    "former_spouses": {"category": "relationships", "label": "Former Spouses", "fills": ["divorce_family_court"], "osint_source": "court_records"},
    "known_relatives": {"category": "relationships", "label": "Known Relatives", "fills": ["current_address"], "osint_source": "public_records"},
    "roommates": {"category": "relationships", "label": "Roommates", "fills": ["current_address"], "osint_source": "social_media"},
    "business_partners": {"category": "relationships", "label": "Business Partners", "fills": ["officers_members"], "osint_source": "sos_search"},
    "property_coowners": {"category": "relationships", "label": "Co-Owners of Property", "fills": ["property_address"], "osint_source": "county_records"},
    "tagged_individuals": {"category": "relationships", "label": "Frequently Tagged Individuals", "fills": [], "osint_source": "social_media"},

    # IV. Location & Movement Signals
    "checkin_locations": {"category": "location", "label": "Check-in Locations", "fills": ["current_address"], "osint_source": "social_media"},
    "tagged_photo_locations": {"category": "location", "label": "Tagged Locations in Photos", "fills": ["current_address"], "osint_source": "social_media"},
    "frequent_cities": {"category": "location", "label": "Frequent Cities / States", "fills": ["state_of_residence"], "osint_source": "social_media"},
    "recent_moves": {"category": "location", "label": "Recently Mentioned Moves", "fills": ["current_address"], "osint_source": "social_media"},
    "vehicle_sightings": {"category": "location", "label": "Vehicle Sightings", "fills": ["vehicles", "current_address"], "osint_source": "social_media"},
    "event_attendance": {"category": "location", "label": "Event Attendance", "fills": ["current_address"], "osint_source": "social_media"},

    # V. Employment & Income Signals
    "employer_announcements": {"category": "employment_signals", "label": "Employer Announcements", "fills": ["employer_name"], "osint_source": "news_search"},
    "job_title_changes": {"category": "employment_signals", "label": "Job Title Changes", "fills": ["employer_name", "job_title"], "osint_source": "linkedin_search"},
    "self_employment_claims": {"category": "employment_signals", "label": "Self-Employment Claims", "fills": ["business_legal_name"], "osint_source": "social_media"},
    "gig_platform_mentions": {"category": "employment_signals", "label": "Gig Platform Mentions", "fills": ["employment_type"], "osint_source": "social_media"},
    "portfolio_websites": {"category": "employment_signals", "label": "Portfolio Websites", "fills": ["business_legal_name", "business_website"], "osint_source": "web_search"},
    "online_resumes": {"category": "employment_signals", "label": "Online Resumes", "fills": ["employer_name", "job_title"], "osint_source": "web_search"},
    "professional_directory": {"category": "employment_signals", "label": "Professional Directory Listings", "fills": ["employer_name", "franchise_licenses"], "osint_source": "web_search"},

    # VI. Business & Commercial Signals
    "domain_ownership": {"category": "business_signals", "label": "Domain Ownership (WHOIS)", "fills": ["business_legal_name", "business_address"], "osint_source": "whois_lookup"},
    "online_storefronts": {"category": "business_signals", "label": "Online Storefronts", "fills": ["business_legal_name", "accounts_receivable"], "osint_source": "web_search"},
    "google_business_profile": {"category": "business_signals", "label": "Google Business Profile", "fills": ["business_address", "business_phone"], "osint_source": "google_search"},
    "review_listings": {"category": "business_signals", "label": "Yelp / Review Listings", "fills": ["business_address"], "osint_source": "web_search"},
    "online_ads": {"category": "business_signals", "label": "Online Ads", "fills": ["business_legal_name"], "osint_source": "web_search"},
    "contractor_vendor_listings": {"category": "business_signals", "label": "Contractor / Vendor Listings", "fills": ["business_licenses"], "osint_source": "web_search"},

    # VII. Property & Asset Signals
    "real_estate_listings": {"category": "asset_signals", "label": "Real Estate Listings", "fills": ["property_address", "property_value"], "osint_source": "zillow_realtor"},
    "rental_listings": {"category": "asset_signals", "label": "Rental Listings", "fills": ["rental_income", "tenants_property_manager"], "osint_source": "web_search"},
    "home_improvement_posts": {"category": "asset_signals", "label": "Home Improvement Posts", "fills": ["property_address"], "osint_source": "social_media"},
    "vehicle_listings_photos": {"category": "asset_signals", "label": "Vehicle Listings/Photos", "fills": ["vehicles"], "osint_source": "social_media"},
    "boat_rv_mentions": {"category": "asset_signals", "label": "Boat / RV Mentions", "fills": ["boats_rvs"], "osint_source": "social_media"},
    "storage_unit_references": {"category": "asset_signals", "label": "Storage Unit References", "fills": ["storage_units"], "osint_source": "social_media"},

    # VIII. Legal & Public Record Signals
    "prior_court_cases": {"category": "legal_signals", "label": "Prior Court Cases", "fills": ["other_judgments", "pending_lawsuits"], "osint_source": "court_records"},
    "civil_filings": {"category": "legal_signals", "label": "Civil Filings", "fills": ["pending_lawsuits"], "osint_source": "court_records"},
    "bankruptcy_mentions": {"category": "legal_signals", "label": "Bankruptcy Mentions", "fills": ["bankruptcy_history"], "osint_source": "pacer"},
    "divorce_filings": {"category": "legal_signals", "label": "Divorce Filings", "fills": ["divorce_family_court"], "osint_source": "court_records"},
    "probate_inheritance": {"category": "legal_signals", "label": "Probate / Inheritance Mentions", "fills": ["trusts_estates", "inheritance_rights"], "osint_source": "court_records"},
    "liens_referenced": {"category": "legal_signals", "label": "Liens Referenced Publicly", "fills": ["liens_against_debtor"], "osint_source": "county_records"},

    # IX. Identity Confirmation Signals
    "age_range_confirmation": {"category": "identity", "label": "Age Range Confirmation", "fills": ["date_of_birth"], "osint_source": "public_records"},
    "middle_initial_usage": {"category": "identity", "label": "Middle Initial Usage", "fills": ["identity_verification"], "osint_source": "public_records"},
    "username_reuse_patterns": {"category": "identity", "label": "Username Reuse Patterns", "fills": ["identity_verification"], "osint_source": "cross_platform"},
    "email_username_correlation": {"category": "identity", "label": "Email-to-Username Correlation", "fills": ["identity_verification"], "osint_source": "cross_platform"},

    # X. Confidence & Triangulation
    "likely_current_city": {"category": "triangulation", "label": "Likely Current City", "fills": ["current_address", "county_of_residence"], "confidence": "medium"},
    "likely_employer": {"category": "triangulation", "label": "Likely Employer", "fills": ["employer_name"], "confidence": "medium"},
    "likely_bank": {"category": "triangulation", "label": "Likely Bank (Indirect Clues)", "fills": ["bank_name"], "confidence": "low"},
    "likely_income_level": {"category": "triangulation", "label": "Likely Income Level", "fills": ["estimated_income"], "confidence": "low"},
    "likely_asset_ownership": {"category": "triangulation", "label": "Likely Asset Ownership", "fills": ["property_address", "vehicles"], "confidence": "medium"},
    "contradictions_flag": {"category": "triangulation", "label": "Contradictions Flag", "fills": [], "confidence": "system"},
    "last_seen_online": {"category": "triangulation", "label": "Last Seen Online Date", "fills": [], "confidence": "system"},
    "osint_completion_score": {"category": "triangulation", "label": "OSINT Completion Score", "fills": [], "confidence": "system"},
    "escalation_recommendation": {"category": "triangulation", "label": "Escalation Recommendation", "fills": [], "confidence": "system"},
}

OSINT_CATEGORIES = {
    "digital": "Digital & Online Footprint",
    "phone": "Phone & Communication",
    "relationships": "Associates & Relationships",
    "location": "Location & Movement Signals",
    "employment_signals": "Employment & Income Signals",
    "business_signals": "Business & Commercial Signals",
    "asset_signals": "Property & Asset Signals",
    "legal_signals": "Legal & Public Record Signals",
    "identity": "Identity Confirmation Signals",
    "triangulation": "Confidence & Triangulation",
}

# Third-party service field coverage
THIRD_PARTY_SERVICES = {
    "tracers": {
        "name": "Tracers / TLO / Accurint",
        "strength": "Identity confirmation, current address, phone, DOB, associates",
        "fills": ["current_address", "date_of_birth", "known_aliases", "prior_addresses", "ssn_last4",
                  "drivers_license", "known_phone_numbers", "known_relatives", "spouse_name"],
        "confidence": "high",
        "cost_range": "$5-15 per search",
    },
    "lexisnexis": {
        "name": "LexisNexis",
        "strength": "Comprehensive — employment, property, vehicles, liens, judgments, bankruptcy",
        "fills": ["employer_name", "employer_address", "property_address", "vehicles", "other_judgments",
                  "liens_against_debtor", "bankruptcy_history", "prior_addresses", "business_legal_name",
                  "officers_members", "bank_name"],
        "confidence": "high",
        "cost_range": "$10-25 per search",
    },
    "work_number": {
        "name": "The Work Number (Equifax)",
        "strength": "Employment and income verification — wage garnishment unlock key",
        "fills": ["employer_name", "employer_address", "pay_frequency", "estimated_income", "employment_type"],
        "confidence": "high",
        "cost_range": "$15-30 per verification",
    },
}


def get_enforcement_readiness(known_fields: dict) -> dict:
    """Given known debtor data, calculate which enforcement methods are available,
    which are conditionally available, and what data is missing to unlock more.
    Also returns unlock path analysis and intelligence recommendations."""
    from enforcement_registry import ENFORCEMENT_METHODS

    available = []
    conditional = []
    blocked = []

    for method in ENFORCEMENT_METHODS:
        method_id = method["id"]

        # Check what fields this method needs
        required_fields = set()
        for field_id, field_def in DEBTOR_DATA_FIELDS.items():
            if method_id in field_def.get("required_for", []) or "all" in field_def.get("required_for", []):
                required_fields.add(field_id)

        # Check what we have — treat "no"/"none"/"false" string values as KNOWN (they answer the question)
        have = set(k for k, v in known_fields.items() if v is not None and v != "")
        missing = required_fields - have
        critical_missing = [f for f in missing if DEBTOR_DATA_FIELDS.get(f, {}).get("priority") == "critical"]

        if not critical_missing and not missing:
            available.append({"method": method_id, "name": method["name"], "status": "available", "missing": []})
        elif not critical_missing:
            conditional.append({"method": method_id, "name": method["name"], "status": "conditional",
                                "missing": list(missing),
                                "missing_labels": [DEBTOR_DATA_FIELDS[f]["label"] for f in missing if f in DEBTOR_DATA_FIELDS]})
        else:
            # Determine which discovery tool or third-party can fill the gap
            fill_methods = []
            fill_services = []
            if any(f in missing for f in ["bank_name", "employer_name", "current_address"]):
                fill_methods.append("debtor_examination")
            if any(f in missing for f in ["bank_name", "employer_name"]):
                fill_methods.append("post_judgment_interrogatories")
            if any(f in missing for f in ["current_address", "employer_name"]):
                fill_methods.append("skip_tracing_court")

            # Check which third-party services can fill
            for svc_id, svc in THIRD_PARTY_SERVICES.items():
                if any(f in svc["fills"] for f in missing):
                    fill_services.append({"service": svc_id, "name": svc["name"],
                                          "fills": [f for f in missing if f in svc["fills"]]})

            blocked.append({"method": method_id, "name": method["name"], "status": "blocked",
                            "missing_critical": list(critical_missing),
                            "missing_labels": [DEBTOR_DATA_FIELDS[f]["label"] for f in critical_missing if f in DEBTOR_DATA_FIELDS],
                            "recommended_discovery": fill_methods,
                            "recommended_services": fill_services})

    total = len(available) + len(conditional) + len(blocked)
    score = int((len(available) + len(conditional) * 0.5) / max(total, 1) * 100)

    # Analyze unlock paths
    have = set(k for k, v in known_fields.items() if v is not None and v != "" and v is not False)
    unlock_status = {}
    for path_id, path_def in UNLOCK_PATHS.items():
        path_fields = path_def["fields"]
        path_present = [f for f in path_fields if f in have]
        path_missing = [f for f in path_fields if f not in have]
        unlock_status[path_id] = {
            "name": path_def["enables"],
            "unlocked": len(path_missing) == 0,
            "present": path_present,
            "missing": path_missing,
            "missing_labels": [DEBTOR_DATA_FIELDS[f]["label"] for f in path_missing if f in DEBTOR_DATA_FIELDS],
            "methods_enabled": path_def["methods"] if len(path_missing) == 0 else [],
        }

    return {
        "enforcement_readiness_score": score,
        "available": available,
        "conditional": conditional,
        "blocked": blocked,
        "unlock_paths": unlock_status,
        "summary": {
            "available_count": len(available),
            "conditional_count": len(conditional),
            "blocked_count": len(blocked),
            "total_methods": total,
        }
    }


def get_fields_by_layer(layer: int) -> dict:
    """Get all fields for a specific intake layer"""
    return {k: v for k, v in DEBTOR_DATA_FIELDS.items()
            if v.get("intake_layer") == layer}


def get_missing_for_unlock(known_fields: dict) -> dict:
    """Show what fields are missing to unlock each enforcement path"""
    have = set(k for k, v in known_fields.items() if v is not None and v != "")
    result = {}
    for path_id, path_def in UNLOCK_PATHS.items():
        missing = [f for f in path_def["fields"] if f not in have]
        result[path_id] = {
            "unlocked": len(missing) == 0,
            "missing": missing,
            "missing_labels": [DEBTOR_DATA_FIELDS[f]["label"] for f in missing if f in DEBTOR_DATA_FIELDS],
            "enables": path_def["enables"],
        }
    return result


def map_osint_to_enforcement(osint_findings: dict) -> dict:
    """Map OSINT findings to enforcement data fields.
    Input: dict of osint_field_id: value
    Output: dict of enforcement_field_id: {value, source, confidence}"""
    mapped = {}
    for osint_id, value in osint_findings.items():
        if not value:
            continue
        osint_def = OSINT_FIELDS.get(osint_id, {})
        fills = osint_def.get("fills", [])
        confidence = osint_def.get("confidence", "medium")
        for enforcement_field in fills:
            if enforcement_field in DEBTOR_DATA_FIELDS:
                mapped[enforcement_field] = {
                    "value": value,
                    "source_type": "osint",
                    "source_detail": osint_def.get("osint_source", "unknown"),
                    "confidence": confidence,
                    "osint_field": osint_id,
                }
    return mapped
