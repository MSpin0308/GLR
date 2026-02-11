# GLRS Master Debtor Data Model v1
# 100 enforcement fields + 79 OSINT fields
# Each field maps to which enforcement methods it enables

DEBTOR_DATA_FIELDS = {
    # ===== I. CORE IDENTIFICATION =====
    "full_legal_name": {"category": "core_id", "label": "Full Legal Name", "required_for": ["all"], "priority": "critical"},
    "known_aliases": {"category": "core_id", "label": "Known Aliases / DBAs", "required_for": ["alter_ego_discovery", "successor_liability"], "priority": "high"},
    "date_of_birth": {"category": "core_id", "label": "Date of Birth", "required_for": ["bank_levy", "wage_garnishment", "debtor_examination"], "priority": "high"},
    "ssn_full": {"category": "core_id", "label": "SSN (Full)", "required_for": ["bank_levy", "state_tax_intercept", "wage_garnishment"], "priority": "high", "tier": 0},
    "ssn_last4": {"category": "core_id", "label": "SSN (Last 4)", "required_for": ["identity_verification"], "priority": "medium", "tier": 1},
    "drivers_license": {"category": "core_id", "label": "Driver's License #", "required_for": ["vehicle_seizure", "identity_verification"], "priority": "medium"},
    "judgment_case_number": {"category": "core_id", "label": "Judgment Case Number", "required_for": ["all"], "priority": "critical"},
    "court_name": {"category": "core_id", "label": "Court Name", "required_for": ["all"], "priority": "critical"},
    "judgment_date": {"category": "core_id", "label": "Judgment Date", "required_for": ["all", "judgment_renewal"], "priority": "critical"},
    "judgment_amount": {"category": "core_id", "label": "Judgment Amount", "required_for": ["all"], "priority": "critical"},
    "current_balance": {"category": "core_id", "label": "Current Balance Owed", "required_for": ["all"], "priority": "critical"},
    "judgment_status": {"category": "core_id", "label": "Judgment Status", "required_for": ["all"], "priority": "critical"},

    # ===== II. ADDRESS & LOCATION =====
    "current_address": {"category": "address", "label": "Current Physical Address", "required_for": ["writ_of_execution", "debtor_examination", "personal_property_levy"], "priority": "critical"},
    "prior_addresses": {"category": "address", "label": "Prior Addresses", "required_for": ["skip_tracing"], "priority": "medium"},
    "mailing_address": {"category": "address", "label": "Mailing Address", "required_for": ["debtor_notice_letters"], "priority": "high"},
    "county_of_residence": {"category": "address", "label": "County of Residence", "required_for": ["writ_of_execution", "judgment_lien_real_property"], "priority": "high"},
    "state_of_residence": {"category": "address", "label": "State of Residence", "required_for": ["judgment_domestication"], "priority": "high"},

    # ===== III. EMPLOYMENT & INCOME =====
    "employer_name": {"category": "employment", "label": "Employer Name", "required_for": ["wage_garnishment"], "priority": "critical"},
    "employer_address": {"category": "employment", "label": "Employer Address", "required_for": ["wage_garnishment"], "priority": "critical"},
    "employer_phone": {"category": "employment", "label": "Employer Phone", "required_for": ["wage_garnishment"], "priority": "high"},
    "job_title": {"category": "employment", "label": "Job Title", "required_for": [], "priority": "low"},
    "employment_type": {"category": "employment", "label": "Employment Type (W2/1099)", "required_for": ["wage_garnishment", "earnings_garnishment_1099"], "priority": "high"},
    "pay_frequency": {"category": "employment", "label": "Pay Frequency", "required_for": ["wage_garnishment"], "priority": "medium"},
    "estimated_income": {"category": "employment", "label": "Estimated Income", "required_for": ["wage_garnishment"], "priority": "medium"},

    # ===== IV. BUSINESS INFORMATION =====
    "business_legal_name": {"category": "business", "label": "Business Legal Name", "required_for": ["ucc1_filing", "charging_order", "accounts_receivable_garnishment"], "priority": "high"},
    "business_dbas": {"category": "business", "label": "Business DBAs", "required_for": ["ucc1_filing"], "priority": "medium"},
    "entity_type": {"category": "business", "label": "Entity Type (LLC/Corp/etc)", "required_for": ["charging_order", "alter_ego_discovery"], "priority": "high"},
    "state_of_formation": {"category": "business", "label": "State of Formation", "required_for": ["ucc1_filing"], "priority": "medium"},
    "sos_id_number": {"category": "business", "label": "Secretary of State ID", "required_for": ["ucc1_filing"], "priority": "medium"},
    "ein": {"category": "business", "label": "EIN", "required_for": ["accounts_receivable_garnishment"], "priority": "medium", "tier": 0},
    "business_address": {"category": "business", "label": "Business Address", "required_for": ["till_tap", "keeper_levy"], "priority": "high"},
    "officers_members": {"category": "business", "label": "Officers / Members", "required_for": ["alter_ego_discovery", "charging_order"], "priority": "high"},

    # ===== V. BANKING & FINANCIAL =====
    "bank_name": {"category": "banking", "label": "Bank Name", "required_for": ["bank_levy"], "priority": "critical"},
    "bank_branch": {"category": "banking", "label": "Bank Branch Location", "required_for": ["bank_levy"], "priority": "high"},
    "account_type": {"category": "banking", "label": "Account Type", "required_for": ["bank_levy"], "priority": "medium"},
    "partial_account_number": {"category": "banking", "label": "Partial Account Number", "required_for": ["bank_levy"], "priority": "medium", "tier": 0},
    "payment_processors": {"category": "banking", "label": "Payment Processors (Stripe/PayPal)", "required_for": ["subpoena_third_party"], "priority": "medium"},

    # ===== VI. ASSETS - PERSONAL =====
    "vehicles": {"category": "personal_assets", "label": "Vehicles (Year/Make/Model/VIN)", "required_for": ["vehicle_seizure"], "priority": "high"},
    "boats_rvs": {"category": "personal_assets", "label": "Boats / RVs / Trailers", "required_for": ["personal_property_levy"], "priority": "medium"},
    "equipment": {"category": "personal_assets", "label": "Equipment / Machinery", "required_for": ["personal_property_levy", "writ_of_execution"], "priority": "medium"},
    "storage_units": {"category": "personal_assets", "label": "Storage Units", "required_for": ["personal_property_levy"], "priority": "low"},

    # ===== VII. ASSETS - REAL PROPERTY =====
    "property_address": {"category": "real_property", "label": "Property Address", "required_for": ["judgment_lien_real_property", "forced_sale"], "priority": "high"},
    "property_apn": {"category": "real_property", "label": "APN / Parcel Number", "required_for": ["judgment_lien_real_property"], "priority": "medium"},
    "property_value": {"category": "real_property", "label": "Estimated Property Value", "required_for": ["forced_sale"], "priority": "medium"},
    "mortgage_holder": {"category": "real_property", "label": "Mortgage Holder", "required_for": ["forced_sale"], "priority": "medium"},
    "equity_estimate": {"category": "real_property", "label": "Equity Estimate", "required_for": ["forced_sale"], "priority": "high"},
    "rental_income": {"category": "real_property", "label": "Rental Income", "required_for": ["rent_garnishment"], "priority": "medium"},

    # ===== VIII. INCOME STREAMS =====
    "accounts_receivable": {"category": "income_streams", "label": "Accounts Receivable", "required_for": ["accounts_receivable_garnishment"], "priority": "medium"},
    "contractual_income": {"category": "income_streams", "label": "Contractual Income", "required_for": ["assignment_orders"], "priority": "medium"},
    "royalties": {"category": "income_streams", "label": "Royalties", "required_for": ["royalty_garnishment"], "priority": "low"},
    "settlement_proceeds": {"category": "income_streams", "label": "Settlement Proceeds", "required_for": ["settlement_proceeds_intercept"], "priority": "medium"},

    # ===== IX. LEGAL STATUS =====
    "other_judgments": {"category": "legal", "label": "Other Judgments", "required_for": ["parallel_enforcement"], "priority": "medium"},
    "liens_against_debtor": {"category": "legal", "label": "Liens Filed Against Debtor", "required_for": ["abstract_of_judgment"], "priority": "medium"},
    "bankruptcy_history": {"category": "legal", "label": "Bankruptcy History", "required_for": ["all"], "priority": "critical"},
    "pending_lawsuits": {"category": "legal", "label": "Pending Lawsuits", "required_for": [], "priority": "low"},
    "attorney_representation": {"category": "legal", "label": "Attorney Representation", "required_for": [], "priority": "medium"},

    # ===== X. COMPLIANCE =====
    "prior_garnishments": {"category": "compliance", "label": "Prior Garnishments", "required_for": ["wage_garnishment"], "priority": "medium"},
    "prior_levies": {"category": "compliance", "label": "Prior Levies", "required_for": ["bank_levy"], "priority": "medium"},
    "history_of_noncompliance": {"category": "compliance", "label": "History of Non-Compliance", "required_for": ["civil_contempt", "motion_to_compel"], "priority": "high"},
    "known_exemptions": {"category": "compliance", "label": "Known Exemptions Claimed", "required_for": ["wage_garnishment", "bank_levy"], "priority": "medium"},

    # ===== XI. META =====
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
    "meta": "System / Meta Fields",
}


def get_enforcement_readiness(known_fields: dict) -> dict:
    """Given known debtor data, calculate which enforcement methods are available,
    which are conditionally available, and what data is missing to unlock more."""
    from enforcement_registry import ENFORCEMENT_METHODS

    available = []
    conditional = []
    blocked = []

    for method in ENFORCEMENT_METHODS:
        method_id = method["id"]
        prereqs = method.get("prerequisites", [])

        # Check what fields this method needs
        required_fields = set()
        for field_id, field_def in DEBTOR_DATA_FIELDS.items():
            if method_id in field_def.get("required_for", []) or "all" in field_def.get("required_for", []):
                required_fields.add(field_id)

        # Check what we have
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
            # Determine which discovery tool can fill the gap
            fill_methods = []
            if any(f in missing for f in ["bank_name", "employer_name", "current_address"]):
                fill_methods.append("debtor_examination")
            if any(f in missing for f in ["bank_name", "employer_name"]):
                fill_methods.append("post_judgment_interrogatories")
            if any(f in missing for f in ["current_address", "employer_name"]):
                fill_methods.append("skip_tracing")

            blocked.append({"method": method_id, "name": method["name"], "status": "blocked",
                            "missing_critical": list(critical_missing),
                            "missing_labels": [DEBTOR_DATA_FIELDS[f]["label"] for f in critical_missing if f in DEBTOR_DATA_FIELDS],
                            "recommended_discovery": fill_methods})

    total = len(available) + len(conditional) + len(blocked)
    score = int((len(available) + len(conditional) * 0.5) / max(total, 1) * 100)

    return {
        "enforcement_readiness_score": score,
        "available": available,
        "conditional": conditional,
        "blocked": blocked,
        "summary": {
            "available_count": len(available),
            "conditional_count": len(conditional),
            "blocked_count": len(blocked),
            "total_methods": total,
        }
    }
