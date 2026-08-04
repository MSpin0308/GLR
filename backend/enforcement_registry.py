"""Enforcement Method Registry — Master list of all 79 enforcement methods
with per-state availability, required forms, and document requirements."""

# Each method has:
# - id: unique identifier
# - name: display name
# - category: which category it falls under
# - requires_court_forms: True if official court forms must be fetched
# - supplementary_docs: list of documents DocForge needs to generate
# - prerequisites: what data/conditions must be met before this can be used
# - states: dict of state-specific config (available, statute, forms, deadlines)

ENFORCEMENT_CATEGORIES = {
    "discovery": "Court-Compelled Information & Discovery",
    "non_compliance": "Enforcement for Non-Compliance",
    "income_seizure": "Income & Cash Flow Seizure",
    "property_seizure": "Property & Asset Seizure",
    "real_estate": "Real Estate & Lien Strategies",
    "business": "Business-Specific Pressure Tools",
    "judgment_expansion": "Judgment Expansion & Mobility",
    "administrative": "Administrative & Regulatory Pressure",
    "strategic": "Strategic & Psychological Leverage",
}

ENFORCEMENT_METHODS = [
    # ====== I. DISCOVERY ======
    {"id": "debtor_examination", "name": "Debtor Examination / Order for Appearance", "category": "discovery", "number": 1,
     "requires_court_forms": True, "supplementary_docs": ["cover_letter", "proof_of_service"],
     "prerequisites": ["active_judgment", "debtor_identified"],
     "states": {
         "WI": {"available": True, "statute": "WI Stat. § 816.03", "court_form": True, "deadline_days": None},
         "MI": {"available": True, "statute": "MCR 2.621", "court_form": True},
         "IN": {"available": True, "statute": "IC 34-55-8", "court_form": True},
         "IL": {"available": True, "statute": "735 ILCS 5/2-1402", "court_form": True},
         "MN": {"available": True, "statute": "MN Stat. § 571.51", "court_form": True},
     }},
    {"id": "post_judgment_interrogatories", "name": "Post-Judgment Interrogatories", "category": "discovery", "number": 2,
     "requires_court_forms": True, "supplementary_docs": ["cover_letter", "proof_of_service"],
     "prerequisites": ["active_judgment"],
     "states": {
         "WI": {"available": True, "statute": "WI Stat. § 816.03"},
         "MI": {"available": True, "statute": "MCR 2.309"},
         "IN": {"available": True, "statute": "Ind. Trial Rule 33"},
         "IL": {"available": True, "statute": "735 ILCS 5/2-1402"},
         "MN": {"available": True, "statute": "MN R. Civ. P. 33"},
     }},
    {"id": "requests_for_production", "name": "Requests for Production of Documents", "category": "discovery", "number": 3,
     "requires_court_forms": False, "supplementary_docs": ["request_for_production", "cover_letter", "proof_of_service"],
     "prerequisites": ["active_judgment"]},
    {"id": "subpoena_debtor", "name": "Subpoena to Judgment Debtor", "category": "discovery", "number": 4,
     "requires_court_forms": True, "supplementary_docs": ["cover_letter"],
     "prerequisites": ["active_judgment", "debtor_address"]},
    {"id": "subpoena_third_party", "name": "Subpoena to Third Parties", "category": "discovery", "number": 5,
     "requires_court_forms": True, "supplementary_docs": ["cover_letter", "proof_of_service"],
     "prerequisites": ["active_judgment", "third_party_identified"]},
    {"id": "mandatory_asset_disclosure", "name": "Mandatory Asset Disclosure Statement", "category": "discovery", "number": 6,
     "requires_court_forms": True, "supplementary_docs": [],
     "prerequisites": ["active_judgment"]},
    {"id": "sworn_financial_statement", "name": "Sworn Financial Statement", "category": "discovery", "number": 7,
     "requires_court_forms": True, "supplementary_docs": [],
     "prerequisites": ["active_judgment"]},

    # ====== III. INCOME & CASH FLOW SEIZURE ======
    {"id": "wage_garnishment", "name": "Wage Garnishment (W-2)", "category": "income_seizure", "number": 27,
     "requires_court_forms": True,
     "supplementary_docs": ["sheriff_levy_instructions", "employer_compliance_letter", "debtor_notice_letter", "cover_sheet"],
     "prerequisites": ["active_judgment", "employer_name", "employer_address"],
     "states": {
         "WI": {"available": True, "statute": "WI Stat. § 812.01-812.44", "court_form": True,
                "exempt_amount": "75% of disposable earnings or 30x federal min wage",
                "renewal_required": True, "renewal_period_days": 90},
         "MI": {"available": True, "statute": "MCL 600.4011-600.4012", "court_form": True,
                "exempt_amount": "40x federal min wage per pay period"},
         "IN": {"available": True, "statute": "IC 34-25-3", "court_form": True,
                "exempt_amount": "75% of disposable earnings or 30x min wage"},
         "IL": {"available": True, "statute": "735 ILCS 5/12-801 et seq.", "court_form": True,
                "exempt_amount": "Greater of 85% or 45x min wage per week"},
         "MN": {"available": True, "statute": "MN Stat. § 571.72", "court_form": True,
                "exempt_amount": "75% of disposable earnings or 40x min wage"},
     }},
    {"id": "earnings_garnishment_1099", "name": "Earnings Garnishment (1099/Contractors)", "category": "income_seizure", "number": 28,
     "requires_court_forms": True, "supplementary_docs": ["sheriff_levy_instructions", "debtor_notice_letter"],
     "prerequisites": ["active_judgment", "income_source_identified"]},
    {"id": "bank_levy", "name": "Bank Account Levy", "category": "income_seizure", "number": 29,
     "requires_court_forms": True,
     "supplementary_docs": ["sheriff_levy_instructions", "bank_levy_notice", "debtor_notice_letter"],
     "prerequisites": ["active_judgment", "bank_identified"],
     "states": {
         "WI": {"available": True, "statute": "WI Stat. § 816.04"},
         "MI": {"available": True, "statute": "MCL 600.6104"},
         "IN": {"available": True, "statute": "IC 34-55-1"},
         "IL": {"available": True, "statute": "735 ILCS 5/12-701"},
         "MN": {"available": True, "statute": "MN Stat. § 550.135"},
     }},
    {"id": "repeated_bank_levy", "name": "Repeated Bank Levies", "category": "income_seizure", "number": 30,
     "requires_court_forms": True, "supplementary_docs": ["sheriff_levy_instructions", "debtor_notice_letter"],
     "prerequisites": ["active_judgment", "bank_identified", "previous_levy_on_file"]},
    {"id": "third_party_debt_garnishment", "name": "Third-Party Debt Garnishment", "category": "income_seizure", "number": 31,
     "requires_court_forms": True, "supplementary_docs": ["garnishment_notice"],
     "prerequisites": ["active_judgment", "third_party_debt_identified"]},
    {"id": "accounts_receivable_garnishment", "name": "Accounts Receivable Garnishment", "category": "income_seizure", "number": 32,
     "requires_court_forms": True, "supplementary_docs": ["garnishment_notice", "debtor_notice_letter"],
     "prerequisites": ["active_judgment", "debtor_is_business"]},
    {"id": "till_tap", "name": "Till Tap (Business Cash Seizure)", "category": "income_seizure", "number": 33,
     "requires_court_forms": True, "supplementary_docs": ["sheriff_levy_instructions", "writ_application"],
     "prerequisites": ["active_judgment", "debtor_is_business", "business_location_known"]},
    {"id": "keeper_levy", "name": "Keeper Levy (On-Site Revenue Capture)", "category": "income_seizure", "number": 34,
     "requires_court_forms": True, "supplementary_docs": ["sheriff_levy_instructions", "keeper_order"],
     "prerequisites": ["active_judgment", "debtor_is_business", "business_location_known"]},

    # ====== IV. PROPERTY & ASSET SEIZURE ======
    {"id": "writ_of_execution", "name": "Writ of Execution", "category": "property_seizure", "number": 40,
     "requires_court_forms": True,
     "supplementary_docs": ["sheriff_levy_instructions", "debtor_notice_letter", "property_description"],
     "prerequisites": ["active_judgment"],
     "states": {
         "WI": {"available": True, "statute": "WI Stat. § 815.01"},
         "MI": {"available": True, "statute": "MCL 600.6001"},
         "IN": {"available": True, "statute": "IC 34-55-1-2"},
         "IL": {"available": True, "statute": "735 ILCS 5/12-101"},
         "MN": {"available": True, "statute": "MN Stat. § 550.01"},
     }},
    {"id": "personal_property_levy", "name": "Personal Property Levy", "category": "property_seizure", "number": 41,
     "requires_court_forms": True, "supplementary_docs": ["sheriff_levy_instructions", "property_inventory"],
     "prerequisites": ["active_judgment", "property_identified"]},
    {"id": "vehicle_seizure", "name": "Vehicle Seizure", "category": "property_seizure", "number": 44,
     "requires_court_forms": True, "supplementary_docs": ["sheriff_levy_instructions", "vehicle_description"],
     "prerequisites": ["active_judgment", "vehicle_identified"]},
    {"id": "turnover_order", "name": "Turnover Orders", "category": "property_seizure", "number": 48,
     "requires_court_forms": True, "supplementary_docs": ["motion_for_turnover", "proposed_order"],
     "prerequisites": ["active_judgment", "asset_identified"]},

    # ====== V. REAL ESTATE & LIENS ======
    {"id": "abstract_of_judgment", "name": "Abstract of Judgment Filing", "category": "real_estate", "number": 50,
     "requires_court_forms": True, "supplementary_docs": [],
     "prerequisites": ["active_judgment"],
     "states": {
         "WI": {"available": True, "statute": "WI Stat. § 806.15"},
         "MI": {"available": True, "statute": "MCL 600.2081"},
         "IN": {"available": True, "statute": "IC 34-55-9-2"},
         "IL": {"available": True, "statute": "735 ILCS 5/12-101"},
         "MN": {"available": True, "statute": "MN Stat. § 548.09"},
     }},
    {"id": "judgment_lien_real_property", "name": "Judgment Lien on Real Property", "category": "real_estate", "number": 51,
     "requires_court_forms": True, "supplementary_docs": ["lien_notice"],
     "prerequisites": ["active_judgment", "real_property_identified"]},
    {"id": "forced_sale", "name": "Forced Sale of Property", "category": "real_estate", "number": 53,
     "requires_court_forms": True, "supplementary_docs": ["motion_for_sale", "proposed_order", "debtor_notice_letter"],
     "prerequisites": ["active_judgment", "judgment_lien_filed", "equity_confirmed"]},

    # ====== VI. BUSINESS TOOLS ======
    {"id": "ucc1_filing", "name": "UCC-1 Filing Against Business Assets", "category": "business", "number": 56,
     "requires_court_forms": False, "supplementary_docs": ["ucc1_form", "cover_letter"],
     "prerequisites": ["active_judgment", "debtor_is_business"]},
    {"id": "charging_order", "name": "Charging Orders (LLC/Partnership)", "category": "business", "number": 59,
     "requires_court_forms": True, "supplementary_docs": ["motion_for_charging_order", "proposed_order"],
     "prerequisites": ["active_judgment", "debtor_has_business_interest"]},

    # ====== VII. JUDGMENT EXPANSION ======
    {"id": "judgment_domestication", "name": "Judgment Domestication (Foreign Judgment)", "category": "judgment_expansion", "number": 65,
     "requires_court_forms": True, "supplementary_docs": ["domestication_affidavit", "certified_judgment_copy"],
     "prerequisites": ["active_judgment", "debtor_in_different_state"],
     "states": {
         "WI": {"available": True, "statute": "WI Stat. § 806.24 (UEFJA)"},
         "MI": {"available": True, "statute": "MCL 691.1171 (UEFJA)"},
         "IN": {"available": True, "statute": "IC 34-54-11 (UEFJA)"},
         "IL": {"available": True, "statute": "735 ILCS 5/12-650 (UEFJA)"},
         "MN": {"available": True, "statute": "MN Stat. § 548.27 (UEFJA)"},
     }},
    {"id": "judgment_renewal", "name": "Judgment Renewal / Revival", "category": "judgment_expansion", "number": 66,
     "requires_court_forms": True, "supplementary_docs": ["renewal_motion", "affidavit_of_balance"],
     "prerequisites": ["active_judgment"],
     "states": {
         "WI": {"available": True, "statute": "WI Stat. § 806.15(4)", "renewal_period_years": 20},
         "MI": {"available": True, "statute": "MCL 600.5809(3)", "renewal_period_years": 10},
         "IN": {"available": True, "statute": "IC 34-11-2-12", "renewal_period_years": 20},
         "IL": {"available": True, "statute": "735 ILCS 5/12-108", "renewal_period_years": 7, "revivable_to": 20},
         "MN": {"available": True, "statute": "MN Stat. § 550.01", "renewal_period_years": 10},
     }},

    # ====== VIII. ADMINISTRATIVE ======
    {"id": "state_tax_intercept", "name": "State Tax Refund Intercept", "category": "administrative", "number": 72,
     "requires_court_forms": True, "supplementary_docs": ["intercept_application"],
     "prerequisites": ["active_judgment"],
     "states": {
         "WI": {"available": True, "statute": "WI Stat. § 71.93"},
         "MI": {"available": True, "statute": "MCL 205.30a"},
         "IN": {"available": False, "note": "Limited availability"},
         "IL": {"available": True, "statute": "735 ILCS 5/2-1601.1"},
         "MN": {"available": True, "statute": "MN Stat. § 270A"},
     }},

    # ====== IX. STRATEGIC ======
    {"id": "parallel_enforcement", "name": "Parallel Enforcement Actions", "category": "strategic", "number": 75,
     "requires_court_forms": False, "supplementary_docs": ["enforcement_strategy_memo"],
     "prerequisites": ["active_judgment", "multiple_assets_identified"]},
    {"id": "settlement_pressure", "name": "Settlement Pressure via Operational Disruption", "category": "strategic", "number": 78,
     "requires_court_forms": False, "supplementary_docs": ["settlement_offer_letter"],
     "prerequisites": ["active_judgment", "debtor_is_business"]},

    # ====== ENFORCEMENT FOR NON-COMPLIANCE ======
    {"id": "motion_to_compel", "name": "Motion to Compel Discovery", "category": "non_compliance", "number": 21,
     "requires_court_forms": True, "supplementary_docs": ["motion_brief", "proposed_order", "proof_of_service"],
     "prerequisites": ["active_judgment", "discovery_request_served", "noncompliance_documented"]},
    {"id": "civil_contempt", "name": "Civil Contempt Proceedings", "category": "non_compliance", "number": 23,
     "requires_court_forms": True, "supplementary_docs": ["contempt_motion", "affidavit", "proposed_order"],
     "prerequisites": ["active_judgment", "court_order_violated"]},
    {"id": "bench_warrant", "name": "Bench Warrant for Failure to Appear", "category": "non_compliance", "number": 24,
     "requires_court_forms": True, "supplementary_docs": ["motion_for_warrant", "proof_of_service_of_order"],
     "prerequisites": ["active_judgment", "debtor_failed_to_appear"]},
]

def get_methods_by_category():
    result = {}
    for m in ENFORCEMENT_METHODS:
        cat = m["category"]
        if cat not in result:
            result[cat] = []
        result[cat].append(m)
    return result

def get_method(method_id):
    for m in ENFORCEMENT_METHODS:
        if m["id"] == method_id:
            return m
    return None

def get_available_methods_for_state(state):
    available = []
    for m in ENFORCEMENT_METHODS:
        state_info = m.get("states", {}).get(state)
        if state_info and state_info.get("available", True):
            available.append({**m, "state_info": state_info})
        elif "states" not in m:
            available.append(m)
    return available

def get_required_documents(method_id, state):
    method = get_method(method_id)
    if not method:
        return []
    docs = []
    if method["requires_court_forms"]:
        docs.append({"type": "court_form", "source": "fetch_from_court", "state": state})
    for doc in method.get("supplementary_docs", []):
        docs.append({"type": doc, "source": "docforge_generate"})
    return docs

# ====== REMAINING METHODS (8-20: Discovery continued) ======
ENFORCEMENT_METHODS.extend([
    {"id": "court_ordered_asset_declaration", "name": "Court-Ordered Asset Declaration", "category": "discovery", "number": 8,
     "requires_court_forms": True, "supplementary_docs": ["motion_for_asset_declaration", "proposed_order"],
     "prerequisites": ["active_judgment"]},
    {"id": "deposition_debtor", "name": "Deposition of Judgment Debtor", "category": "discovery", "number": 9,
     "requires_court_forms": True, "supplementary_docs": ["notice_of_deposition", "deposition_questions"],
     "prerequisites": ["active_judgment", "debtor_address"]},
    {"id": "deposition_business_officers", "name": "Deposition of Business Officers", "category": "discovery", "number": 10,
     "requires_court_forms": True, "supplementary_docs": ["notice_of_deposition", "subpoena_duces_tecum"],
     "prerequisites": ["active_judgment", "debtor_is_business", "officers_members"]},
    {"id": "subpoena_tax_records", "name": "Subpoena for Tax Records", "category": "discovery", "number": 11,
     "requires_court_forms": True, "supplementary_docs": ["subpoena_duces_tecum", "cover_letter"],
     "prerequisites": ["active_judgment"]},
    {"id": "subpoena_payment_processors", "name": "Subpoena to Payment Processors", "category": "discovery", "number": 12,
     "requires_court_forms": True, "supplementary_docs": ["subpoena_duces_tecum", "cover_letter"],
     "prerequisites": ["active_judgment", "payment_processors"]},
    {"id": "subpoena_landlords", "name": "Subpoena to Property Managers/Landlords", "category": "discovery", "number": 13,
     "requires_court_forms": True, "supplementary_docs": ["subpoena_duces_tecum"],
     "prerequisites": ["active_judgment"]},
    {"id": "subpoena_utilities", "name": "Subpoena to Utility Providers", "category": "discovery", "number": 14,
     "requires_court_forms": True, "supplementary_docs": ["subpoena_duces_tecum"],
     "prerequisites": ["active_judgment"]},
    {"id": "skip_tracing_court", "name": "Skip Tracing via Court Discovery", "category": "discovery", "number": 15,
     "requires_court_forms": False, "supplementary_docs": ["discovery_plan"],
     "prerequisites": ["active_judgment"]},
    {"id": "employment_verification_court", "name": "Employment Verification via Court Process", "category": "discovery", "number": 16,
     "requires_court_forms": True, "supplementary_docs": ["subpoena_duces_tecum"],
     "prerequisites": ["active_judgment"]},
    {"id": "business_record_examination", "name": "Business Record Examination", "category": "discovery", "number": 17,
     "requires_court_forms": True, "supplementary_docs": ["subpoena_duces_tecum", "notice_of_examination"],
     "prerequisites": ["active_judgment", "debtor_is_business"]},
    {"id": "alter_ego_discovery", "name": "Alter Ego / Veil Piercing Discovery", "category": "discovery", "number": 18,
     "requires_court_forms": False, "supplementary_docs": ["motion_for_alter_ego", "discovery_requests", "proposed_order"],
     "prerequisites": ["active_judgment", "debtor_is_business", "officers_members"]},
    {"id": "successor_liability_discovery", "name": "Successor Liability Discovery", "category": "discovery", "number": 19,
     "requires_court_forms": False, "supplementary_docs": ["discovery_requests", "subpoena_duces_tecum"],
     "prerequisites": ["active_judgment", "debtor_is_business"]},
    {"id": "ownership_interest_discovery", "name": "Ownership Interest Discovery (LLC/Partnership)", "category": "discovery", "number": 20,
     "requires_court_forms": False, "supplementary_docs": ["interrogatories", "requests_for_production"],
     "prerequisites": ["active_judgment", "debtor_has_business_interest"]},

    # ====== Non-Compliance (22, 25, 26) ======
    {"id": "motion_for_sanctions", "name": "Motion for Sanctions", "category": "non_compliance", "number": 22,
     "requires_court_forms": False, "supplementary_docs": ["motion_brief", "affidavit", "proposed_order"],
     "prerequisites": ["active_judgment", "noncompliance_documented"]},
    {"id": "coercive_monetary_sanctions", "name": "Coercive Monetary Sanctions", "category": "non_compliance", "number": 25,
     "requires_court_forms": False, "supplementary_docs": ["motion_brief", "proposed_order"],
     "prerequisites": ["active_judgment", "court_order_violated"]},
    {"id": "court_ordered_compliance", "name": "Court-Ordered Compliance Deadlines", "category": "non_compliance", "number": 26,
     "requires_court_forms": False, "supplementary_docs": ["proposed_order"],
     "prerequisites": ["active_judgment"]},

    # ====== Income (35-39) ======
    {"id": "assignment_orders", "name": "Assignment Orders for Income Streams", "category": "income_seizure", "number": 35,
     "requires_court_forms": True, "supplementary_docs": ["motion_for_assignment", "proposed_order"],
     "prerequisites": ["active_judgment", "income_source_identified"]},
    {"id": "rent_garnishment", "name": "Rent Garnishment", "category": "income_seizure", "number": 36,
     "requires_court_forms": True, "supplementary_docs": ["garnishment_notice", "tenant_notice"],
     "prerequisites": ["active_judgment", "rental_income"]},
    {"id": "royalty_garnishment", "name": "Royalty Garnishment", "category": "income_seizure", "number": 37,
     "requires_court_forms": True, "supplementary_docs": ["garnishment_notice"],
     "prerequisites": ["active_judgment"]},
    {"id": "commission_garnishment", "name": "Commission Garnishment", "category": "income_seizure", "number": 38,
     "requires_court_forms": True, "supplementary_docs": ["garnishment_notice"],
     "prerequisites": ["active_judgment", "income_source_identified"]},
    {"id": "settlement_proceeds_intercept", "name": "Settlement Proceeds Intercept", "category": "income_seizure", "number": 39,
     "requires_court_forms": True, "supplementary_docs": ["motion_to_intercept", "proposed_order"],
     "prerequisites": ["active_judgment", "settlement_proceeds"]},

    # ====== Property (42-43, 45-47, 49) ======
    {"id": "business_equipment_seizure", "name": "Business Equipment Seizure", "category": "property_seizure", "number": 42,
     "requires_court_forms": True, "supplementary_docs": ["sheriff_levy_instructions", "property_inventory"],
     "prerequisites": ["active_judgment", "debtor_is_business", "business_location_known"]},
    {"id": "inventory_seizure", "name": "Inventory Seizure", "category": "property_seizure", "number": 43,
     "requires_court_forms": True, "supplementary_docs": ["sheriff_levy_instructions", "property_inventory"],
     "prerequisites": ["active_judgment", "debtor_is_business"]},
    {"id": "boat_rv_seizure", "name": "Boat / RV Seizure", "category": "property_seizure", "number": 45,
     "requires_court_forms": True, "supplementary_docs": ["sheriff_levy_instructions", "property_description"],
     "prerequisites": ["active_judgment", "boats_rvs"]},
    {"id": "jewelry_seizure", "name": "Jewelry / Non-Exempt Asset Seizure", "category": "property_seizure", "number": 46,
     "requires_court_forms": True, "supplementary_docs": ["sheriff_levy_instructions"],
     "prerequisites": ["active_judgment"]},
    {"id": "sheriffs_sale", "name": "Sheriff's Sale / Auction", "category": "property_seizure", "number": 47,
     "requires_court_forms": True, "supplementary_docs": ["notice_of_sale", "publication_notice"],
     "prerequisites": ["active_judgment", "property_seized"]},
    {"id": "safe_deposit_box_levy", "name": "Safe Deposit Box Levy", "category": "property_seizure", "number": 49,
     "requires_court_forms": True, "supplementary_docs": ["sheriff_levy_instructions", "court_order"],
     "prerequisites": ["active_judgment"]},

    # ====== Real Estate (52, 54, 55) ======
    {"id": "judgment_lien_commercial", "name": "Judgment Lien on Commercial Property", "category": "real_estate", "number": 52,
     "requires_court_forms": True, "supplementary_docs": ["lien_notice"],
     "prerequisites": ["active_judgment", "property_address"]},
    {"id": "rental_property_lien", "name": "Rental Property Lien", "category": "real_estate", "number": 54,
     "requires_court_forms": True, "supplementary_docs": ["lien_notice"],
     "prerequisites": ["active_judgment", "property_address"]},
    {"id": "equity_capture", "name": "Equity Capture via Sale/Refinance Pressure", "category": "real_estate", "number": 55,
     "requires_court_forms": False, "supplementary_docs": ["demand_letter"],
     "prerequisites": ["active_judgment", "judgment_lien_filed", "equity_estimate"]},

    # ====== Business (57-58, 60-62) ======
    {"id": "sos_filings", "name": "Secretary of State Filings", "category": "business", "number": 57,
     "requires_court_forms": False, "supplementary_docs": ["ucc1_form"],
     "prerequisites": ["active_judgment", "debtor_is_business"]},
    {"id": "corporate_standing_interference", "name": "Corporate Standing Interference", "category": "business", "number": 58,
     "requires_court_forms": False, "supplementary_docs": ["demand_letter"],
     "prerequisites": ["active_judgment", "debtor_is_business"]},
    {"id": "alter_ego_enforcement", "name": "Alter Ego Liability Enforcement", "category": "business", "number": 60,
     "requires_court_forms": True, "supplementary_docs": ["motion_for_alter_ego", "proposed_order"],
     "prerequisites": ["active_judgment", "alter_ego_discovery_complete"]},
    {"id": "successor_enforcement", "name": "Successor Business Enforcement", "category": "business", "number": 61,
     "requires_court_forms": True, "supplementary_docs": ["motion_for_successor", "proposed_order"],
     "prerequisites": ["active_judgment", "successor_identified"]},
    {"id": "franchise_license_pressure", "name": "Franchise/License Pressure", "category": "business", "number": 62,
     "requires_court_forms": False, "supplementary_docs": ["demand_letter"],
     "prerequisites": ["active_judgment", "debtor_has_license"]},

    # ====== Judgment Expansion (63-64, 67-68) ======
    {"id": "judgment_assignment", "name": "Judgment Assignment", "category": "judgment_expansion", "number": 63,
     "requires_court_forms": True, "supplementary_docs": ["assignment_agreement", "notice_of_assignment"],
     "prerequisites": ["active_judgment"]},
    {"id": "judgment_reassignment", "name": "Judgment Re-Assignment", "category": "judgment_expansion", "number": 64,
     "requires_court_forms": True, "supplementary_docs": ["reassignment_agreement", "notice_of_reassignment"],
     "prerequisites": ["active_judgment"]},
    {"id": "post_judgment_cost_capitalization", "name": "Post-Judgment Cost Capitalization", "category": "judgment_expansion", "number": 67,
     "requires_court_forms": True, "supplementary_docs": ["cost_memorandum", "affidavit_of_costs"],
     "prerequisites": ["active_judgment"]},
    {"id": "interest_accrual_enforcement", "name": "Interest Accrual Enforcement", "category": "judgment_expansion", "number": 68,
     "requires_court_forms": False, "supplementary_docs": ["interest_calculation", "affidavit_of_balance"],
     "prerequisites": ["active_judgment"]},

    # ====== Administrative (69-71, 73-74) ======
    {"id": "professional_license_enforcement", "name": "Professional License Enforcement", "category": "administrative", "number": 69,
     "requires_court_forms": False, "supplementary_docs": ["demand_letter", "license_board_complaint"],
     "prerequisites": ["active_judgment", "debtor_has_license"]},
    {"id": "contractor_license_interference", "name": "Contractor License Interference", "category": "administrative", "number": 70,
     "requires_court_forms": False, "supplementary_docs": ["demand_letter"],
     "prerequisites": ["active_judgment", "debtor_has_license"]},
    {"id": "liquor_license_pressure", "name": "Liquor License Pressure", "category": "administrative", "number": 71,
     "requires_court_forms": False, "supplementary_docs": ["demand_letter"],
     "prerequisites": ["active_judgment", "debtor_has_license"]},
    {"id": "public_record_reporting", "name": "Public Record Reporting", "category": "administrative", "number": 73,
     "requires_court_forms": False, "supplementary_docs": [],
     "prerequisites": ["active_judgment"]},
    {"id": "credit_bureau_reporting", "name": "Credit Bureau Reporting", "category": "administrative", "number": 74,
     "requires_court_forms": False, "supplementary_docs": [],
     "prerequisites": ["active_judgment"]},

    # ====== Strategic (76-77, 79) ======
    {"id": "staggered_escalation", "name": "Staggered Enforcement Escalation", "category": "strategic", "number": 76,
     "requires_court_forms": False, "supplementary_docs": ["enforcement_strategy_memo"],
     "prerequisites": ["active_judgment"]},
    {"id": "deadline_engineering", "name": "Deadline Engineering", "category": "strategic", "number": 77,
     "requires_court_forms": False, "supplementary_docs": ["enforcement_strategy_memo"],
     "prerequisites": ["active_judgment"]},
    {"id": "compliance_for_relief", "name": "Compliance-for-Relief Negotiations", "category": "strategic", "number": 79,
     "requires_court_forms": False, "supplementary_docs": ["settlement_offer_letter", "compliance_agreement"],
     "prerequisites": ["active_judgment"]},
])
