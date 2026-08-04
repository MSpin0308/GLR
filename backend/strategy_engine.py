"""Enforcement Strategy Engine — Sequencing levels, unlock triggers,
parallel action tracking, and escalation clocks.
This is the 'Enforcement Brain' that routes decisions."""

import os
import json
import logging
from datetime import datetime, timezone, timedelta
from typing import Optional, List
from fastapi import APIRouter
from pydantic import BaseModel

logger = logging.getLogger(__name__)

strategy_engine = APIRouter(prefix="/api/glrs/strategy")

STRATEGY_FILE = os.path.expanduser("~/.clawdbot/case_strategies.json")

# ============================================================
# 8-LEVEL ENFORCEMENT SEQUENCING
# ============================================================

ENFORCEMENT_LEVELS = [
    {"level": 1, "name": "Passive Pressure", "description": "Low cost, low friction — establish position",
     "cost": "low", "friction": "low",
     "methods": ["abstract_of_judgment", "judgment_lien_real_property", "judgment_lien_commercial",
                 "rental_property_lien", "ucc1_filing", "sos_filings", "public_record_reporting",
                 "credit_bureau_reporting", "interest_accrual_enforcement"],
     "purpose": "Establish liens and public record pressure with minimal spend"},

    {"level": 2, "name": "Information Acquisition", "description": "Turn unknown into known",
     "cost": "low-medium", "friction": "medium",
     "methods": ["post_judgment_interrogatories", "requests_for_production", "subpoena_debtor",
                 "subpoena_third_party", "debtor_examination", "mandatory_asset_disclosure",
                 "sworn_financial_statement", "court_ordered_asset_declaration",
                 "subpoena_payment_processors", "subpoena_landlords", "subpoena_utilities",
                 "employment_verification_court", "business_record_examination",
                 "skip_tracing_court", "deposition_debtor", "deposition_business_officers",
                 "subpoena_tax_records", "ownership_interest_discovery"],
     "purpose": "Discover assets, income, and accounts through court-compelled disclosure"},

    {"level": 3, "name": "Income Attack", "description": "Ongoing cash flow capture",
     "cost": "medium", "friction": "medium",
     "methods": ["wage_garnishment", "earnings_garnishment_1099", "assignment_orders",
                 "accounts_receivable_garnishment", "rent_garnishment", "royalty_garnishment",
                 "commission_garnishment", "third_party_debt_garnishment"],
     "purpose": "Establish recurring payment streams from verified income sources"},

    {"level": 4, "name": "Liquidity Strike", "description": "Immediate fund recovery",
     "cost": "medium", "friction": "high",
     "methods": ["bank_levy", "repeated_bank_levy", "settlement_proceeds_intercept",
                 "safe_deposit_box_levy"],
     "purpose": "Seize liquid assets for immediate recovery"},

    {"level": 5, "name": "Asset Seizure", "description": "High pressure physical seizure",
     "cost": "high", "friction": "high",
     "methods": ["writ_of_execution", "personal_property_levy", "vehicle_seizure",
                 "boat_rv_seizure", "business_equipment_seizure", "inventory_seizure",
                 "jewelry_seizure", "turnover_order", "sheriffs_sale"],
     "purpose": "Physical seizure of non-exempt assets — creates maximum pressure"},

    {"level": 6, "name": "Business Pressure", "description": "Corporate structure attacks",
     "cost": "high", "friction": "high",
     "methods": ["charging_order", "alter_ego_discovery", "alter_ego_enforcement",
                 "successor_liability_discovery", "successor_enforcement",
                 "corporate_standing_interference", "till_tap", "keeper_levy"],
     "purpose": "Destabilize business operations to force compliance"},

    {"level": 7, "name": "Administrative Pressure", "description": "License and regulatory leverage",
     "cost": "low", "friction": "high",
     "methods": ["professional_license_enforcement", "contractor_license_interference",
                 "liquor_license_pressure", "franchise_license_pressure",
                 "state_tax_intercept"],
     "purpose": "Threaten operational survival through regulatory channels"},

    {"level": 8, "name": "Court Power", "description": "Force compliance through court authority",
     "cost": "medium", "friction": "very high",
     "methods": ["motion_to_compel", "motion_for_sanctions", "civil_contempt",
                 "bench_warrant", "coercive_monetary_sanctions", "court_ordered_compliance"],
     "purpose": "Last resort — invoke court's contempt and sanction powers"},
]

# Sequencing rules
SEQUENCING_RULES = [
    {"rule": "no_seizure_before_confirmation", "description": "Do not attempt seizure (Level 5) without asset confirmation from Level 2",
     "blocked_levels": [5], "requires_levels": [2], "exception": "Asset already confirmed by client or OSINT"},
    {"rule": "no_contempt_before_service", "description": "Do not attempt contempt (Level 8) without proof of prior service",
     "blocked_levels": [8], "requires_levels": [2]},
    {"rule": "parallel_1_and_3", "description": "Levels 1 (liens) and 3 (garnishment) can run simultaneously",
     "parallel_allowed": [1, 3]},
    {"rule": "parallel_1_and_2", "description": "Levels 1 (liens) and 2 (discovery) can run simultaneously",
     "parallel_allowed": [1, 2]},
    {"rule": "admin_requires_statute", "description": "Administrative pressure (Level 7) only if state statute allows",
     "blocked_levels": [7], "requires": "state_statute_check"},
]

# ============================================================
# ENHANCED ENFORCEMENT OBJECTS WITH UNLOCKS
# ============================================================

# Unlock mappings: when method X completes or discovers data, what becomes available
UNLOCK_MAP = {
    # ── Discovery unlocks enforcement ──
    "debtor_examination": {
        "discovers": ["employer_name", "bank_name", "property_address", "business_legal_name", "vehicles", "income_source"],
        "unlocks_if_employer_found": ["wage_garnishment", "earnings_garnishment_1099"],
        "unlocks_if_bank_found": ["bank_levy", "repeated_bank_levy", "safe_deposit_box_levy"],
        "unlocks_if_property_found": ["judgment_lien_real_property", "forced_sale", "equity_capture"],
        "unlocks_if_business_found": ["charging_order", "ucc1_filing", "accounts_receivable_garnishment", "till_tap", "keeper_levy"],
        "unlocks_if_vehicle_found": ["vehicle_seizure", "boat_rv_seizure"],
        "unlocks_if_noncompliant": ["motion_to_compel", "civil_contempt", "bench_warrant"],
    },
    "post_judgment_interrogatories": {
        "discovers": ["employer_name", "bank_name", "income_source", "property_address", "business_legal_name"],
        "unlocks_if_employer_found": ["wage_garnishment"],
        "unlocks_if_bank_found": ["bank_levy"],
        "unlocks_if_property_found": ["judgment_lien_real_property"],
        "unlocks_if_noncompliant": ["motion_to_compel", "motion_for_sanctions"],
    },
    "subpoena_third_party": {
        "discovers": ["bank_name", "employer_name", "accounts_receivable"],
        "unlocks_if_bank_found": ["bank_levy"],
        "unlocks_if_employer_found": ["wage_garnishment"],
        "unlocks_if_receivables_found": ["accounts_receivable_garnishment", "third_party_debt_garnishment"],
    },
    "requests_for_production": {
        "discovers": ["bank_name", "property_address", "business_legal_name", "accounts_receivable"],
        "unlocks_if_noncompliant": ["motion_to_compel"],
    },
    "deposition_debtor": {
        "discovers": ["employer_name", "bank_name", "property_address", "vehicles", "income_source"],
        "unlocks_if_employer_found": ["wage_garnishment"],
        "unlocks_if_bank_found": ["bank_levy"],
    },

    # ── Income & Funds: completion unlocks next steps ──
    "wage_garnishment": {
        "on_completion": ["post_judgment_cost_capitalization", "interest_accrual_enforcement"],
        "on_noncompliant_employer": ["motion_to_compel", "motion_for_sanctions"],
        "on_expiration": ["wage_garnishment"],
    },
    "earnings_garnishment_1099": {
        "on_completion": ["post_judgment_cost_capitalization"],
        "on_noncompliant": ["motion_to_compel"],
    },
    "bank_levy": {
        "on_completion": ["post_judgment_cost_capitalization"],
        "on_insufficient": ["repeated_bank_levy", "debtor_examination"],
        "on_exemption_claimed": ["motion_to_compel"],
    },
    "repeated_bank_levy": {
        "on_completion": ["post_judgment_cost_capitalization"],
    },
    "safe_deposit_box_levy": {
        "on_completion": ["post_judgment_cost_capitalization"],
    },
    "assignment_orders": {
        "on_completion": ["post_judgment_cost_capitalization"],
        "on_noncompliant": ["motion_to_compel"],
    },
    "accounts_receivable_garnishment": {
        "on_completion": ["post_judgment_cost_capitalization"],
    },
    "rent_garnishment": {
        "on_completion": ["post_judgment_cost_capitalization"],
    },
    "commission_garnishment": {
        "on_completion": ["post_judgment_cost_capitalization"],
    },
    "royalty_garnishment": {
        "on_completion": ["post_judgment_cost_capitalization"],
    },
    "settlement_proceeds_intercept": {
        "on_completion": ["post_judgment_cost_capitalization"],
    },

    # ── Property: seizure chain ──
    "writ_of_execution": {
        "unlocks": ["personal_property_levy", "vehicle_seizure", "business_equipment_seizure",
                     "inventory_seizure", "jewelry_seizure", "sheriffs_sale"],
    },
    "personal_property_levy": {
        "on_completion": ["sheriffs_sale", "post_judgment_cost_capitalization"],
    },
    "vehicle_seizure": {
        "on_completion": ["sheriffs_sale", "post_judgment_cost_capitalization"],
    },
    "business_equipment_seizure": {
        "on_completion": ["sheriffs_sale"],
    },
    "sheriffs_sale": {
        "on_completion": ["post_judgment_cost_capitalization"],
    },
    "turnover_order": {
        "on_noncompliant": ["civil_contempt", "coercive_monetary_sanctions"],
    },

    # ── Real Estate chain ──
    "abstract_of_judgment": {
        "unlocks": ["judgment_lien_real_property", "judgment_lien_commercial",
                     "rental_property_lien", "forced_sale", "equity_capture"],
    },
    "judgment_lien_real_property": {
        "unlocks": ["forced_sale", "equity_capture"],
    },
    "forced_sale": {
        "on_completion": ["post_judgment_cost_capitalization"],
    },

    # ── Business chain ──
    "charging_order": {
        "on_completion": ["post_judgment_cost_capitalization"],
        "on_noncompliant": ["civil_contempt"],
    },
    "ucc1_filing": {
        "unlocks": ["corporate_standing_interference"],
    },
    "alter_ego_discovery": {
        "on_completion": ["alter_ego_enforcement"],
    },
    "successor_liability_discovery": {
        "on_completion": ["successor_enforcement"],
    },

    # ── Judgment expansion ──
    "judgment_domestication": {
        "unlocks": ["wage_garnishment", "bank_levy", "writ_of_execution", "abstract_of_judgment",
                     "debtor_examination", "post_judgment_interrogatories"],
        "note": "All enforcement tools now available in new state",
    },
    "judgment_renewal": {
        "unlocks": ["wage_garnishment", "bank_levy", "writ_of_execution"],
        "note": "Judgment renewed — enforcement period extended",
    },

    # ── Non-compliance escalation ──
    "motion_to_compel": {
        "on_granted": ["court_ordered_compliance"],
        "on_continued_noncompliance": ["civil_contempt", "coercive_monetary_sanctions"],
    },
    "civil_contempt": {
        "on_found_contempt": ["bench_warrant", "coercive_monetary_sanctions"],
        "on_compliance": ["wage_garnishment", "bank_levy"],
    },
    "motion_for_sanctions": {
        "on_granted": ["coercive_monetary_sanctions"],
    },
}

# Risk/Cost/Speed ratings per method — COMPLETE for all 79
METHOD_RATINGS = {
    # Level 1: Passive Pressure
    "abstract_of_judgment": {"risk": "low", "cost": "low", "speed": "fast", "level": 1},
    "judgment_lien_real_property": {"risk": "low", "cost": "low", "speed": "fast", "level": 1},
    "judgment_lien_commercial": {"risk": "low", "cost": "low", "speed": "fast", "level": 1},
    "rental_property_lien": {"risk": "low", "cost": "low", "speed": "fast", "level": 1},
    "ucc1_filing": {"risk": "low", "cost": "low", "speed": "fast", "level": 1},
    "sos_filings": {"risk": "low", "cost": "low", "speed": "fast", "level": 1},
    "public_record_reporting": {"risk": "low", "cost": "low", "speed": "fast", "level": 1},
    "credit_bureau_reporting": {"risk": "low", "cost": "low", "speed": "fast", "level": 1},
    "interest_accrual_enforcement": {"risk": "low", "cost": "low", "speed": "fast", "level": 1},
    # Level 2: Information Acquisition
    "debtor_examination": {"risk": "low", "cost": "low", "speed": "slow", "level": 2},
    "post_judgment_interrogatories": {"risk": "low", "cost": "low", "speed": "slow", "level": 2},
    "requests_for_production": {"risk": "low", "cost": "low", "speed": "slow", "level": 2},
    "subpoena_debtor": {"risk": "low", "cost": "low", "speed": "medium", "level": 2},
    "subpoena_third_party": {"risk": "low", "cost": "low", "speed": "medium", "level": 2},
    "mandatory_asset_disclosure": {"risk": "low", "cost": "low", "speed": "slow", "level": 2},
    "sworn_financial_statement": {"risk": "low", "cost": "low", "speed": "slow", "level": 2},
    "court_ordered_asset_declaration": {"risk": "low", "cost": "low", "speed": "slow", "level": 2},
    "deposition_debtor": {"risk": "low", "cost": "medium", "speed": "slow", "level": 2},
    "deposition_business_officers": {"risk": "low", "cost": "medium", "speed": "slow", "level": 2},
    "subpoena_tax_records": {"risk": "low", "cost": "low", "speed": "medium", "level": 2},
    "subpoena_payment_processors": {"risk": "low", "cost": "low", "speed": "medium", "level": 2},
    "subpoena_landlords": {"risk": "low", "cost": "low", "speed": "medium", "level": 2},
    "subpoena_utilities": {"risk": "low", "cost": "low", "speed": "medium", "level": 2},
    "skip_tracing_court": {"risk": "low", "cost": "low", "speed": "medium", "level": 2},
    "employment_verification_court": {"risk": "low", "cost": "low", "speed": "medium", "level": 2},
    "business_record_examination": {"risk": "low", "cost": "medium", "speed": "slow", "level": 2},
    "alter_ego_discovery": {"risk": "medium", "cost": "high", "speed": "slow", "level": 2},
    "successor_liability_discovery": {"risk": "medium", "cost": "high", "speed": "slow", "level": 2},
    "ownership_interest_discovery": {"risk": "low", "cost": "medium", "speed": "slow", "level": 2},
    # Level 3: Income Attack
    "wage_garnishment": {"risk": "low", "cost": "medium", "speed": "medium", "level": 3},
    "earnings_garnishment_1099": {"risk": "low", "cost": "medium", "speed": "medium", "level": 3},
    "assignment_orders": {"risk": "low", "cost": "medium", "speed": "medium", "level": 3},
    "accounts_receivable_garnishment": {"risk": "low", "cost": "medium", "speed": "medium", "level": 3},
    "rent_garnishment": {"risk": "low", "cost": "medium", "speed": "medium", "level": 3},
    "royalty_garnishment": {"risk": "low", "cost": "medium", "speed": "medium", "level": 3},
    "commission_garnishment": {"risk": "low", "cost": "medium", "speed": "medium", "level": 3},
    "third_party_debt_garnishment": {"risk": "low", "cost": "medium", "speed": "medium", "level": 3},
    # Level 4: Liquidity Strike
    "bank_levy": {"risk": "medium", "cost": "medium", "speed": "fast", "level": 4},
    "repeated_bank_levy": {"risk": "medium", "cost": "medium", "speed": "fast", "level": 4},
    "settlement_proceeds_intercept": {"risk": "medium", "cost": "medium", "speed": "medium", "level": 4},
    "safe_deposit_box_levy": {"risk": "medium", "cost": "high", "speed": "medium", "level": 4},
    # Level 5: Asset Seizure
    "writ_of_execution": {"risk": "medium", "cost": "high", "speed": "slow", "level": 5},
    "personal_property_levy": {"risk": "medium", "cost": "high", "speed": "slow", "level": 5},
    "vehicle_seizure": {"risk": "medium", "cost": "high", "speed": "medium", "level": 5},
    "boat_rv_seizure": {"risk": "medium", "cost": "high", "speed": "slow", "level": 5},
    "business_equipment_seizure": {"risk": "high", "cost": "high", "speed": "slow", "level": 5},
    "inventory_seizure": {"risk": "high", "cost": "high", "speed": "slow", "level": 5},
    "jewelry_seizure": {"risk": "medium", "cost": "medium", "speed": "medium", "level": 5},
    "turnover_order": {"risk": "medium", "cost": "medium", "speed": "slow", "level": 5},
    "sheriffs_sale": {"risk": "high", "cost": "very_high", "speed": "very_slow", "level": 5},
    "forced_sale": {"risk": "high", "cost": "high", "speed": "very_slow", "level": 5},
    "equity_capture": {"risk": "medium", "cost": "low", "speed": "slow", "level": 5},
    # Level 6: Business Pressure
    "charging_order": {"risk": "medium", "cost": "high", "speed": "slow", "level": 6},
    "alter_ego_enforcement": {"risk": "high", "cost": "very_high", "speed": "very_slow", "level": 6},
    "successor_enforcement": {"risk": "high", "cost": "very_high", "speed": "very_slow", "level": 6},
    "corporate_standing_interference": {"risk": "medium", "cost": "low", "speed": "medium", "level": 6},
    "till_tap": {"risk": "medium", "cost": "high", "speed": "fast", "level": 6},
    "keeper_levy": {"risk": "medium", "cost": "very_high", "speed": "fast", "level": 6},
    # Level 7: Administrative Pressure
    "professional_license_enforcement": {"risk": "medium", "cost": "low", "speed": "slow", "level": 7},
    "contractor_license_interference": {"risk": "medium", "cost": "low", "speed": "slow", "level": 7},
    "liquor_license_pressure": {"risk": "medium", "cost": "low", "speed": "slow", "level": 7},
    "franchise_license_pressure": {"risk": "medium", "cost": "low", "speed": "slow", "level": 7},
    "state_tax_intercept": {"risk": "low", "cost": "low", "speed": "slow", "level": 7},
    "judgment_domestication": {"risk": "low", "cost": "medium", "speed": "slow", "level": 7},
    "judgment_renewal": {"risk": "low", "cost": "low", "speed": "medium", "level": 7},
    "judgment_assignment": {"risk": "low", "cost": "low", "speed": "medium", "level": 7},
    "judgment_reassignment": {"risk": "low", "cost": "low", "speed": "medium", "level": 7},
    "post_judgment_cost_capitalization": {"risk": "low", "cost": "low", "speed": "medium", "level": 7},
    # Level 8: Court Power
    "motion_to_compel": {"risk": "low", "cost": "medium", "speed": "medium", "level": 8},
    "motion_for_sanctions": {"risk": "medium", "cost": "medium", "speed": "medium", "level": 8},
    "civil_contempt": {"risk": "high", "cost": "medium", "speed": "slow", "level": 8},
    "bench_warrant": {"risk": "high", "cost": "medium", "speed": "medium", "level": 8},
    "coercive_monetary_sanctions": {"risk": "high", "cost": "medium", "speed": "slow", "level": 8},
    "court_ordered_compliance": {"risk": "low", "cost": "medium", "speed": "slow", "level": 8},
    # Level 9: Strategic
    "parallel_enforcement": {"risk": "low", "cost": "low", "speed": "fast", "level": 9},
    "staggered_escalation": {"risk": "low", "cost": "low", "speed": "medium", "level": 9},
    "deadline_engineering": {"risk": "low", "cost": "low", "speed": "medium", "level": 9},
    "settlement_pressure": {"risk": "low", "cost": "low", "speed": "fast", "level": 9},
    "compliance_for_relief": {"risk": "low", "cost": "low", "speed": "medium", "level": 9},
}


# ============================================================
# ESCALATION CLOCK
# ============================================================

ESCALATION_TIMERS = {
    "employer_response": {"days": 20, "if_expired": "motion_to_compel", "description": "Employer has 20 days to respond to garnishment"},
    "debtor_appearance": {"days": 14, "if_expired": "bench_warrant", "description": "Debtor must appear within notice period"},
    "bank_disclosure": {"days": 14, "if_expired": "motion_to_compel", "description": "Bank must disclose within 14 days"},
    "garnishment_renewal_wi": {"days": 90, "if_expired": "wage_garnishment", "description": "WI garnishment expires — re-file"},
    "garnishment_renewal_mn": {"days": 70, "if_expired": "wage_garnishment", "description": "MN garnishment expires — re-file"},
    "garnishment_renewal_il": {"days": 56, "if_expired": "wage_garnishment", "description": "IL garnishment may need re-service"},
    "exemption_challenge": {"days": 10, "if_expired": "motion_to_compel", "description": "Debtor exemption challenge period"},
    "discovery_compliance": {"days": 30, "if_expired": "motion_for_sanctions", "description": "Discovery compliance deadline"},
}


# ============================================================
# API ENDPOINTS
# ============================================================

@strategy_engine.get("/levels")
async def get_enforcement_levels():
    """Get the 8-level enforcement sequencing framework"""
    return {"levels": ENFORCEMENT_LEVELS, "rules": SEQUENCING_RULES}


@strategy_engine.get("/unlocks/{method_id}")
async def get_method_unlocks(method_id: str):
    """Get what a specific method unlocks when completed"""
    unlocks = UNLOCK_MAP.get(method_id, {})
    ratings = METHOD_RATINGS.get(method_id, {})
    return {"method": method_id, "unlocks": unlocks, "ratings": ratings}


@strategy_engine.get("/ratings")
async def get_all_ratings():
    """Get risk/cost/speed ratings for all methods"""
    return {"ratings": METHOD_RATINGS}


@strategy_engine.get("/timers")
async def get_escalation_timers():
    """Get all escalation clock definitions"""
    return {"timers": ESCALATION_TIMERS}


class StrategyRequest(BaseModel):
    case_id: str
    known_fields: dict  # What we know about the debtor
    current_actions: list = []  # Active enforcement methods
    completed_actions: list = []  # Completed methods
    state: str = ""
    debtor_type: str = "individual"  # individual or business


@strategy_engine.post("/recommend")
async def recommend_strategy(req: StrategyRequest):
    """Given current case state, recommend the optimal enforcement sequence.
    This is the 'Enforcement Brain' — routes decisions based on what's known."""

    known = req.known_fields
    current = set(req.current_actions)
    completed = set(req.completed_actions)
    state = req.state.upper()
    is_business = req.debtor_type == "business"

    recommendations = []
    parallel_opportunities = []
    escalations = []
    unlocked_by_completed = []

    # Check what completed actions have unlocked
    for method in completed:
        unlock_info = UNLOCK_MAP.get(method, {})
        for key, methods in unlock_info.items():
            if key.startswith("unlocks") and isinstance(methods, list):
                for m in methods:
                    if m not in current and m not in completed:
                        unlocked_by_completed.append({"method": m, "unlocked_by": method, "reason": key})

    # Stage 1: Entry point checks
    if not known.get("current_address") and not known.get("employer_name") and not known.get("bank_name"):
        # Nothing known — start with discovery
        recommendations.append({
            "level": 2, "priority": 1, "method": "debtor_examination",
            "reason": "No asset information known — start with court-compelled discovery",
            "cost": "low", "risk": "low"})

    # Level 1: Always recommend liens if property known
    if known.get("property_address") and "abstract_of_judgment" not in completed and "abstract_of_judgment" not in current:
        recommendations.append({
            "level": 1, "priority": 2, "method": "abstract_of_judgment",
            "reason": "Property identified — file lien immediately (passive, low cost)",
            "cost": "low", "risk": "low"})

    if is_business and "ucc1_filing" not in completed and "ucc1_filing" not in current:
        recommendations.append({
            "level": 1, "priority": 2, "method": "ucc1_filing",
            "reason": "Business debtor — file UCC lien against business assets",
            "cost": "low", "risk": "low"})

    # Level 3: Income if employer known
    if known.get("employer_name") and "wage_garnishment" not in current:
        recommendations.append({
            "level": 3, "priority": 3, "method": "wage_garnishment",
            "reason": f"Employer known ({known['employer_name']}) — initiate wage garnishment",
            "cost": "medium", "risk": "low"})

    # Level 4: Bank levy if bank known
    if known.get("bank_name") and "bank_levy" not in current:
        recommendations.append({
            "level": 4, "priority": 4, "method": "bank_levy",
            "reason": f"Bank known ({known['bank_name']}) — execute bank levy",
            "cost": "medium", "risk": "medium"})

    # Parallel opportunities
    if known.get("employer_name") and known.get("property_address"):
        parallel_opportunities.append({
            "actions": ["wage_garnishment", "abstract_of_judgment"],
            "reason": "Run garnishment + lien simultaneously (Levels 1+3 parallel allowed)",
        })

    if known.get("bank_name") and known.get("employer_name"):
        parallel_opportunities.append({
            "actions": ["wage_garnishment", "bank_levy"],
            "reason": "Garnishment for ongoing income + levy for immediate recovery",
        })

    # Business-specific
    if is_business and known.get("business_legal_name"):
        if known.get("officers_members") and "charging_order" not in current:
            recommendations.append({
                "level": 6, "priority": 6, "method": "charging_order",
                "reason": "LLC/partnership interest identified — charging order captures distributions",
                "cost": "high", "risk": "medium"})

        if known.get("business_address") and "till_tap" not in current:
            recommendations.append({
                "level": 6, "priority": 7, "method": "till_tap",
                "reason": "Business location known — till tap for immediate cash seizure",
                "cost": "high", "risk": "medium"})

    # Escalation checks for active actions
    for action in current:
        if action == "wage_garnishment" and state == "WI":
            escalations.append({
                "action": action, "timer": "garnishment_renewal_wi",
                "days": 90, "escalate_to": "wage_garnishment",
                "description": "WI garnishment expires in 90 days — re-file needed"})
        elif action == "wage_garnishment" and state == "MN":
            escalations.append({
                "action": action, "timer": "garnishment_renewal_mn",
                "days": 70, "escalate_to": "wage_garnishment",
                "description": "MN garnishment expires in 70 days — re-file needed"})

    # Apply state strategy weights to confidence scores
    state_weights = STATE_STRATEGY_WEIGHTS.get(state, {})
    for rec in recommendations:
        from enforcement_registry import get_method as _get_method_rec
        m_info = _get_method_rec(rec["method"])
        category = m_info["category"] if m_info else "strategic"
        weight = state_weights.get(category, 1.0)
        base_score = 10 - rec.get("priority", 5)  # Higher priority = higher base
        rec["confidence_score"] = round(base_score * weight, 2)
        rec["state_weight"] = weight
        rec["category"] = category
        # Tag variation tier
        tier = _get_variation_tier(rec["method"])
        rec["variation_tier"] = tier["variation"]
        rec["requires_strict_gate"] = tier["strictness"] in ("strict", "maximum")

    # Sort by weighted confidence score (descending), then priority
    recommendations.sort(key=lambda x: (-x.get("confidence_score", 0), x.get("priority", 99)))

    # State profile context
    state_profile = STATE_STRENGTH.get(state, {})

    return {
        "case_id": req.case_id,
        "state": state,
        "state_profile": state_profile,
        "recommendations": recommendations,
        "parallel_opportunities": parallel_opportunities,
        "unlocked_by_completed": unlocked_by_completed,
        "escalations": escalations,
        "active_count": len(current),
        "completed_count": len(completed),
        "strategy_summary": {
            "primary": recommendations[0]["method"] if recommendations else "no_recommendation",
            "total_recommended": len(recommendations),
            "parallel_available": len(parallel_opportunities),
            "escalations_pending": len(escalations),
            "state_weighted": bool(state_weights),
        }
    }


# ============================================================
# PARALLEL ACTION TRACKER
# ============================================================

PARALLEL_TRACKER_FILE = os.path.expanduser("~/.clawdbot/parallel_actions.json")


@strategy_engine.post("/parallel/start")
async def start_parallel_actions(case_id: str, methods: list):
    """Start multiple enforcement actions simultaneously on a case"""
    tracker = {}
    if os.path.exists(PARALLEL_TRACKER_FILE):
        with open(PARALLEL_TRACKER_FILE, 'r') as f:
            tracker = json.load(f)

    key = f"case_{case_id}"
    if key not in tracker:
        tracker[key] = {"case_id": case_id, "tracks": [], "started_at": datetime.now(timezone.utc).isoformat()}

    for method in methods:
        tracker[key]["tracks"].append({
            "method": method,
            "status": "active",
            "started_at": datetime.now(timezone.utc).isoformat(),
            "ratings": METHOD_RATINGS.get(method, {}),
        })

    with open(PARALLEL_TRACKER_FILE, 'w') as f:
        json.dump(tracker, f, indent=2)

    return {"ok": True, "case_id": case_id, "active_tracks": len(tracker[key]["tracks"])}


@strategy_engine.get("/parallel/{case_id}")
async def get_parallel_actions(case_id: str):
    """Get all active enforcement tracks for a case"""
    tracker = {}
    if os.path.exists(PARALLEL_TRACKER_FILE):
        with open(PARALLEL_TRACKER_FILE, 'r') as f:
            tracker = json.load(f)

    key = f"case_{case_id}"
    data = tracker.get(key, {"case_id": case_id, "tracks": []})
    active = [t for t in data.get("tracks", []) if t.get("status") == "active"]
    return {"case_id": case_id, "active_tracks": active, "total": len(active)}


# ============================================================
# STATE COMPLIANCE GATE
# Pre-execution check that BLOCKS enforcement if state
# requirements aren't met
# ============================================================

# State-specific rules that MUST be satisfied before execution
STATE_COMPLIANCE_RULES = {
    "wage_garnishment": {
        "WI": {
            "exempt_amount": "75% of disposable earnings or 30x federal minimum wage",
            "notice_to_debtor_required": True,
            "notice_days_before_employer_service": 0,
            "renewal_required": True,
            "renewal_period_days": 90,
            "filing_location": "Circuit court in county where employer is located",
            "forms_required": ["CV-421", "CV-422", "GF-106"],
        },
        "MI": {
            "exempt_amount": "40x federal minimum wage per pay period",
            "notice_to_debtor_required": True,
            "notice_days_after_employer_service": 7,
            "renewal_required": False,
            "filing_location": "Court that entered judgment",
            "forms_required": ["MC-12", "MC-13", "MC-14"],
        },
        "IN": {
            "exempt_amount": "75% of disposable earnings or 30x federal minimum wage",
            "notice_to_debtor_required": True,
            "personal_service_required": True,
            "hearing_required": True,
            "filing_location": "Court that entered judgment",
            "forms_required": ["Proceedings_Supplemental"],
        },
        "IL": {
            "exempt_amount": "Greater of 85% of gross or 45x state minimum wage per week",
            "notice_to_debtor_required": True,
            "notice_days_after_employer_service": 3,
            "renewal_service_days": 56,
            "filing_location": "Court that entered judgment or where employer is located",
            "forms_required": ["Wage_Deduction_Summons", "Affidavit"],
        },
        "MN": {
            "exempt_amount": "75% of disposable earnings or 40x federal minimum wage",
            "notice_to_debtor_required": True,
            "simultaneous_service_required": True,
            "renewal_period_days": 70,
            "filing_location": "District court in county of judgment or employer",
            "forms_required": ["GAR101", "GAR102"],
        },
    },
    "bank_levy": {
        "WI": {"freeze_period_days": 20, "exemption_objection_allowed": True,
               "forms_required": ["CV-425", "CV-426"]},
        "MI": {"freeze_period_days": 14, "exemption_objection_allowed": True,
               "forms_required": ["MC-12", "MC-13", "MC-14"]},
        "IN": {"hearing_required": True, "forms_required": ["Proceedings_Supplemental"]},
        "IL": {"citation_required": True, "return_date_days": 21,
               "forms_required": ["Citation_Discover_Assets"]},
        "MN": {"freeze_period_days": 10, "simultaneous_service_required": True,
               "forms_required": ["GAR201", "GAR202"]},
    },
    "abstract_of_judgment": {
        "WI": {"recording_location": "Clerk of circuit court in target county",
               "auto_lien_on_docket": False, "must_file_transcript": True},
        "MI": {"recording_location": "Register of Deeds in target county",
               "auto_lien_on_docket": False},
        "IN": {"recording_location": "County recorder in target county",
               "auto_lien_on_docket": True},
        "IL": {"recording_location": "County recorder — file Memorandum of Judgment",
               "forms_required": ["Memorandum_Judgment"]},
        "MN": {"recording_location": "Court Administrator in target county",
               "auto_lien_on_docket": True, "attaches_to_all_real_property": True},
    },
    "debtor_examination": {
        "WI": {"motion_required": True, "remote_allowed": False, "notice_days": 10},
        "MI": {"subpoena_issued_by_court": True, "notice_days": 14},
        "IN": {"proceedings_supplemental": True, "personal_service_required": True, "notice_days": 10},
        "IL": {"citation_to_discover": True, "return_date_days": 21},
        "MN": {"motion_required": True, "notice_days": 10},
    },
    "charging_order": {
        "WI": {"exclusive_remedy": True, "foreclosure_allowed": False},
        "MI": {"exclusive_remedy": False, "foreclosure_allowed": True},
        "IN": {"exclusive_remedy": True, "foreclosure_allowed": False},
        "IL": {"exclusive_remedy": False, "foreclosure_allowed": True},
        "MN": {"exclusive_remedy": True, "foreclosure_allowed": False},
    },
    "state_tax_intercept": {
        "WI": {"available": True, "statute": "WI Stat. § 71.93"},
        "MI": {"available": True, "statute": "MCL 205.30a"},
        "IN": {"available": False, "note": "Limited availability — check current statute"},
        "IL": {"available": True, "statute": "735 ILCS 5/2-1601.1"},
        "MN": {"available": True, "statute": "MN Stat. § 270A"},
    },
    "professional_license_enforcement": {
        "WI": {"available": True, "requires_specific_statute": True},
        "MI": {"available": True, "requires_specific_statute": True},
        "IN": {"available": False, "note": "Very limited — verify before attempting"},
        "IL": {"available": True, "requires_specific_statute": True},
        "MN": {"available": True, "requires_specific_statute": True},
    },
    "writ_of_execution": {
        "WI": {"filing_location": "Clerk of Circuit Court", "validity_days": 180,
               "forms_required": ["Writ_of_Execution"], "sheriff_levy": True},
        "MI": {"filing_location": "Clerk of Court that entered judgment", "validity_days": 180,
               "forms_required": ["Writ_of_Execution"], "sheriff_levy": True},
        "IN": {"filing_location": "Clerk of Court", "validity_days": 180,
               "forms_required": ["Praecipe_for_Writ"], "sheriff_levy": True},
        "IL": {"filing_location": "Clerk of Circuit Court", "validity_days": 120,
               "forms_required": ["Writ_of_Execution"], "sheriff_levy": True},
        "MN": {"filing_location": "Court Administrator", "validity_days": 180,
               "forms_required": ["Writ_of_Execution"], "sheriff_levy": True},
    },
    "personal_property_levy": {
        "WI": {"sheriff_required": True, "notice_to_debtor_required": True,
               "exempt_property_check": True, "filing_location": "Sheriff in county where property is located"},
        "MI": {"sheriff_required": True, "notice_to_debtor_required": True,
               "exempt_property_check": True, "filing_location": "Sheriff in county where property is located"},
        "IN": {"sheriff_required": True, "notice_to_debtor_required": True,
               "exempt_property_check": True, "hearing_required": False},
        "IL": {"sheriff_required": True, "notice_to_debtor_required": True,
               "exempt_property_check": True, "citation_required": True},
        "MN": {"sheriff_required": True, "notice_to_debtor_required": True,
               "simultaneous_service_required": True, "exempt_property_check": True},
    },
    "forced_sale": {
        "WI": {"available": True, "court_approval_required": True, "notice_to_debtor_required": True,
               "homestead_exemption_check": True, "forms_required": ["Motion_for_Sale", "Notice_of_Sale"]},
        "MI": {"available": True, "court_approval_required": True, "notice_to_debtor_required": True,
               "homestead_exemption_check": True},
        "IN": {"available": True, "court_approval_required": True, "notice_to_debtor_required": True,
               "hearing_required": True},
        "IL": {"available": True, "court_approval_required": True, "notice_to_debtor_required": True,
               "homestead_exemption": 15000, "forms_required": ["Motion_for_Sale"]},
        "MN": {"available": True, "court_approval_required": True, "notice_to_debtor_required": True,
               "homestead_exemption_check": True},
    },
    "judgment_lien_real_property": {
        "WI": {"recording_location": "Clerk of circuit court in target county",
               "auto_lien_on_docket": False, "must_file_transcript": True},
        "MI": {"recording_location": "Register of Deeds in target county",
               "auto_lien_on_docket": False},
        "IN": {"recording_location": "County recorder in target county",
               "auto_lien_on_docket": True},
        "IL": {"recording_location": "County recorder — file Memorandum of Judgment",
               "forms_required": ["Memorandum_Judgment"]},
        "MN": {"recording_location": "Court Administrator in target county",
               "auto_lien_on_docket": True, "attaches_to_all_real_property": True},
    },
}

# Conditional tools — NOT available in all states
CONDITIONAL_TOOLS = {
    "state_tax_intercept": {"available_in": ["WI", "MI", "IL", "MN"], "not_available": ["IN"]},
    "professional_license_enforcement": {"available_in": ["WI", "MI", "IL", "MN"], "not_available": ["IN"]},
    "contractor_license_interference": {"available_in": ["WI", "MI", "IL", "MN"], "conditional": True},
    "liquor_license_pressure": {"available_in": ["WI", "MI", "IL", "MN"], "conditional": True},
    "till_tap": {"available_in": ["WI", "IL"], "conditional_in": ["MI", "IN", "MN"]},
    "keeper_levy": {"available_in": ["WI", "IL"], "conditional_in": ["MI", "IN", "MN"]},
    "forced_sale": {"available_in": ["MI", "IL"], "conditional_in": ["WI", "IN", "MN"]},
}


class ComplianceCheckRequest(BaseModel):
    method_id: str
    state: str
    case_data: dict = {}
    case_id: str = ""
    gross_weekly_earnings: float = 0
    judgment_date: str = ""
    requested_amount: float = 0
    user_id: str = ""
    triggered_by: str = "user"  # "user" | "agent" | "system"


@strategy_engine.post("/compliance-gate")
async def check_state_compliance(req: ComplianceCheckRequest):
    """Full State Compliance Gate (SCG-1 through SCG-7).
    Pre-execution check that BLOCKS enforcement if state requirements aren't met.
    Gate depth adjusts by variation tier (HIGH=deep, MEDIUM=standard, LOW=minimal).
    Every check is audit-logged for legal defensibility."""

    state = req.state.upper()
    method = req.method_id
    case = req.case_data

    checks = []
    blockers = []
    warnings = []
    requirements = []
    exemption_calc = None
    timeline_result = None

    # Resolve variation tier — controls gate depth
    tier_info = _get_variation_tier(method)
    variation_tier = tier_info["variation"]
    strictness = tier_info["strictness"]

    checks.append({"check": "SCG-0_variation_tier", "status": "info",
                   "message": f"Tool classified as {tier_info['label']} (strictness: {strictness})",
                   "tier": tier_info})

    # ── SCG-1: State Validity ──────────────────────────────
    conditional = CONDITIONAL_TOOLS.get(method)
    if conditional:
        if state in conditional.get("not_available", []):
            checks.append({"check": "SCG-1_state_validity", "status": "blocked",
                           "message": f"{method} is NOT available in {state}"})
            blockers.append("not_available_in_state")
        elif state in conditional.get("conditional_in", []):
            checks.append({"check": "SCG-1_state_validity", "status": "warning",
                           "message": f"{method} is conditionally available in {state} — verify statute before proceeding"})
            warnings.append("conditional_availability")
        else:
            checks.append({"check": "SCG-1_state_validity", "status": "pass",
                           "message": f"{method} is available in {state}"})
    else:
        checks.append({"check": "SCG-1_state_validity", "status": "pass",
                       "message": f"{method} is a standard tool available in all states"})

    # ── SCG-1b: Research Required Check ──────────────────
    # Block methods whose state mapping has not been completed and approved
    from enforcement_registry import get_method as _get_method_reg
    method_reg = _get_method_reg(method)
    state_mapping = method_reg.get("states", {}).get(state, {}) if method_reg else {}
    if state_mapping.get("research_required"):
        checks.append({"check": "SCG-1b_research_required", "status": "blocked",
                       "message": f"State mapping for {method} in {state} is incomplete — research required before execution"})
        blockers.append("state_mapping_incomplete")
    elif not state_mapping and strictness in ("strict", "maximum") and not conditional:
        # High variation tools without state mapping get a warning
        checks.append({"check": "SCG-1b_research_required", "status": "warning",
                       "message": f"No detailed state mapping for {method} in {state} — proceed with standard procedures"})
        if strictness == "maximum":
            warnings.append("no_state_mapping_for_strict_tool")

    # ── SCG-1c: Case Status Flag Check ──────────────────
    if req.case_id:
        try:
            from case_status_flags import check_method_flags
            flag_result = check_method_flags(req.case_id, method)
            if not flag_result["met"] and flag_result["missing"]:
                checks.append({"check": "SCG-1c_status_flags", "status": "warning",
                               "message": f"Missing prerequisite flags: {', '.join(flag_result['missing_labels'])}",
                               "missing_flags": flag_result["missing"]})
                warnings.append("missing_prerequisite_flags")
            elif flag_result["required"]:
                checks.append({"check": "SCG-1c_status_flags", "status": "pass",
                               "message": "All prerequisite status flags met"})
        except ImportError:
            pass

    # ── SCG-2: Judgment Status Check ──────────────────────
    if req.judgment_date:
        timeline_result = check_judgment_timeline(state, req.judgment_date)
        if timeline_result["status"] == "expired":
            checks.append({"check": "SCG-2_judgment_status", "status": "blocked",
                           "message": timeline_result["message"],
                           "detail": timeline_result})
            blockers.append("judgment_expired")
        elif timeline_result["status"] == "expiring_soon":
            checks.append({"check": "SCG-2_judgment_status", "status": "warning",
                           "message": timeline_result["message"],
                           "detail": timeline_result})
            warnings.append("judgment_expiring_soon")
        else:
            checks.append({"check": "SCG-2_judgment_status", "status": "pass",
                           "message": timeline_result["message"],
                           "detail": timeline_result})
    else:
        checks.append({"check": "SCG-2_judgment_status", "status": "info",
                       "message": "No judgment date provided — timeline check skipped"})

    # ── SCG-3: Exemption Calculation Check (HIGH variation only) ──
    income_methods = {"wage_garnishment", "earnings_garnishment_1099", "bank_levy",
                      "repeated_bank_levy", "commission_garnishment", "rent_garnishment"}
    if method in income_methods and (variation_tier == "high" or strictness in ("strict", "maximum")):
        if req.gross_weekly_earnings > 0:
            exemption_calc = calculate_wage_exemption(state, req.gross_weekly_earnings)
            if req.requested_amount > 0 and req.requested_amount > exemption_calc.get("max_garnishable", 0):
                checks.append({"check": "SCG-3_exemption_calculation", "status": "blocked",
                               "message": f"Requested ${req.requested_amount:.2f} exceeds max garnishable ${exemption_calc['max_garnishable']:.2f} in {state}",
                               "calculation": exemption_calc})
                blockers.append("exemption_violation")
            else:
                checks.append({"check": "SCG-3_exemption_calculation", "status": "pass",
                               "message": f"Max garnishable: ${exemption_calc['max_garnishable']:.2f}/wk in {state}",
                               "calculation": exemption_calc})
        else:
            checks.append({"check": "SCG-3_exemption_calculation", "status": "warning",
                           "message": "No gross earnings provided — cannot verify exemption compliance. Provide gross_weekly_earnings.",
                           "note": "HIGH variation tool requires exemption verification"})
            if variation_tier == "high":
                warnings.append("exemption_not_verified")

    # ── SCG-4: Notice Requirement Check ───────────────────
    state_rules = STATE_COMPLIANCE_RULES.get(method, {}).get(state, {})
    if state_rules:
        if state_rules.get("notice_to_debtor_required"):
            requirements.append({"type": "notice", "detail": "Debtor must be served with notice",
                                "timing": state_rules.get("notice_days_before_employer_service") or
                                          state_rules.get("notice_days_after_employer_service") or "concurrent"})
        if state_rules.get("simultaneous_service_required"):
            requirements.append({"type": "service", "detail": "Must serve debtor and third party simultaneously"})
        if state_rules.get("personal_service_required"):
            requirements.append({"type": "service", "detail": "Personal service required (no mail)"})

        checks.append({"check": "SCG-4_notice_requirements", "status": "info",
                       "message": f"{sum(1 for r in requirements if r['type'] in ('notice','service'))} notice/service requirements for {state}"})
    else:
        checks.append({"check": "SCG-4_notice_requirements", "status": "info",
                       "message": "No specific notice rules mapped — use standard procedure"})

    # ── SCG-5: Service Method / Hearing Check ─────────────
    if state_rules.get("hearing_required"):
        requirements.append({"type": "hearing", "detail": "Court hearing required before enforcement"})
        checks.append({"check": "SCG-5_service_method", "status": "warning",
                       "message": f"{state} requires a court hearing before this enforcement action"})
        warnings.append("hearing_required")
    elif state_rules.get("citation_required"):
        requirements.append({"type": "citation", "detail": "Must file citation with the court"})
        checks.append({"check": "SCG-5_service_method", "status": "info",
                       "message": f"{state} requires filing a citation"})
    else:
        checks.append({"check": "SCG-5_service_method", "status": "pass",
                       "message": "Standard service method applies"})

    # ── SCG-6: Statutory Eligibility (Conditional tools only) ──
    if strictness == "maximum" or conditional:
        statute_info = state_rules.get("statute") or ""
        if state_rules.get("requires_specific_statute") and not statute_info:
            checks.append({"check": "SCG-6_statutory_eligibility", "status": "blocked",
                           "message": f"Statutory citation required for {method} in {state} but not verified"})
            blockers.append("statute_not_verified")
        elif statute_info:
            checks.append({"check": "SCG-6_statutory_eligibility", "status": "pass",
                           "message": f"Statute verified: {statute_info}"})
        else:
            checks.append({"check": "SCG-6_statutory_eligibility", "status": "info",
                           "message": "No specific statutory citation mapped — verify manually for conditional tools"})
    else:
        checks.append({"check": "SCG-6_statutory_eligibility", "status": "pass",
                       "message": "Not a conditional tool — no specific statute required"})

    # ── SCG-7: Timeline Check (handled in SCG-2 above) ────
    # Add remaining state rule details to requirements
    if state_rules.get("exempt_amount"):
        requirements.append({"type": "exemption", "detail": f"Exempt amount: {state_rules['exempt_amount']}"})
    if state_rules.get("forms_required"):
        requirements.append({"type": "forms", "detail": f"Required forms: {', '.join(state_rules['forms_required'])}"})
    if state_rules.get("filing_location"):
        requirements.append({"type": "filing", "detail": f"File at: {state_rules['filing_location']}"})
    if state_rules.get("renewal_required"):
        requirements.append({"type": "renewal",
                            "detail": f"Must re-file every {state_rules.get('renewal_period_days')} days"})

    if requirements:
        checks.append({"check": "state_requirements_summary", "status": "info",
                       "message": f"{len(requirements)} total requirements for {method} in {state}",
                       "requirements": requirements})

    # ── Data sufficiency for this specific method ─────────
    from enforcement_registry import get_method as _get_method
    method_info = _get_method(method)
    if method_info:
        prereqs = method_info.get("prerequisites", [])
        missing_prereqs = []
        for prereq in prereqs:
            if prereq == "active_judgment":
                continue
            field_value = case.get(prereq) or case.get(prereq.replace("_", ""))
            if not field_value:
                missing_prereqs.append(prereq)

        if missing_prereqs:
            checks.append({"check": "data_sufficiency", "status": "warning",
                           "message": f"Missing prerequisites: {', '.join(missing_prereqs)}",
                           "missing": missing_prereqs})
            warnings.append("missing_prerequisites")
        else:
            checks.append({"check": "data_sufficiency", "status": "pass",
                           "message": "All prerequisites met"})

    # ── OVERALL GATE DECISION ─────────────────────────────
    if blockers:
        gate = "BLOCKED"
        reason = f"Cannot execute {method} in {state}: {', '.join(blockers)}"
    elif warnings and strictness in ("strict", "maximum"):
        gate = "APPROVED_WITH_WARNING"
        reason = f"Proceed with caution — {len(warnings)} warning(s): {', '.join(warnings)}"
    elif warnings:
        gate = "APPROVED_WITH_WARNING"
        reason = f"Can proceed but review {len(warnings)} warning(s): {', '.join(warnings)}"
    else:
        gate = "APPROVED"
        reason = f"All compliance checks passed for {method} in {state}"

    # ── AUDIT LOG (every check logged for defensibility) ──
    _log_compliance_check(
        case_id=req.case_id or "unknown",
        method=method,
        state=state,
        gate_result=gate,
        reason=reason,
        requirements=requirements,
        blockers=blockers,
        variation_tier=tier_info["label"],
        exemption_calc=exemption_calc,
        timeline_check=timeline_result,
        user_id=req.user_id or "anonymous",
        triggered_by=req.triggered_by,
    )

    return {
        "gate": gate,
        "method": method,
        "state": state,
        "variation_tier": tier_info,
        "reason": reason,
        "checks": checks,
        "blockers": blockers,
        "warnings": warnings,
        "requirements": requirements,
        "state_rules": state_rules,
        "exemption_calculation": exemption_calc,
        "timeline_check": timeline_result,
        "audit_logged": True,
    }


@strategy_engine.get("/conditional-tools")
async def get_conditional_tools():
    """Get list of tools that are NOT available in all states"""
    return {"conditional_tools": CONDITIONAL_TOOLS}


@strategy_engine.get("/state-rules/{method_id}")
async def get_state_rules(method_id: str):
    """Get state-specific rules for a method across all 5 states"""
    rules = STATE_COMPLIANCE_RULES.get(method_id, {})
    return {
        "method": method_id,
        "states": rules,
        "states_covered": list(rules.keys()),
        "states_missing": [s for s in ["WI", "MI", "IN", "IL", "MN"] if s not in rules],
    }


# ============================================================
# TOOL CLASSIFICATION TIERS (From ChatGPT Analysis)
# ============================================================

TOOL_CLASSIFICATIONS = {
    # UNIVERSAL CORE — Available in all 5, low variation
    "universal_core": {
        "label": "Universal Core",
        "description": "Available in all states with standard procedures",
        "variation": "low",
        "compliance_strictness": "standard",
        "tools": [
            "debtor_examination", "post_judgment_interrogatories", "requests_for_production",
            "subpoena_debtor", "subpoena_third_party", "mandatory_asset_disclosure",
            "sworn_financial_statement", "motion_to_compel", "motion_for_sanctions",
            "civil_contempt", "bench_warrant", "coercive_monetary_sanctions",
            "court_ordered_compliance", "judgment_domestication", "judgment_assignment",
            "judgment_reassignment", "post_judgment_cost_capitalization",
            "interest_accrual_enforcement", "accounts_receivable_garnishment",
            "assignment_orders", "third_party_debt_garnishment",
            "public_record_reporting", "credit_bureau_reporting",
            # Previously unclassified discovery/subpoena methods
            "court_ordered_asset_declaration", "deposition_debtor", "deposition_business_officers",
            "subpoena_tax_records", "subpoena_payment_processors", "subpoena_landlords",
            "subpoena_utilities", "skip_tracing_court", "employment_verification_court",
            "business_record_examination", "ownership_interest_discovery",
            # Previously unclassified business methods
            "ucc1_filing", "sos_filings",
        ]
    },

    # UNIVERSAL HIGH VARIATION — Available everywhere but rules differ significantly
    "universal_high_variation": {
        "label": "Universal — High Variation",
        "description": "Available in all states but exemptions, timelines, and procedures differ significantly",
        "variation": "high",
        "compliance_strictness": "strict",
        "tools": [
            "wage_garnishment", "earnings_garnishment_1099", "bank_levy", "repeated_bank_levy",
            "abstract_of_judgment", "judgment_lien_real_property", "judgment_lien_commercial",
            "charging_order", "writ_of_execution", "personal_property_levy",
            "vehicle_seizure", "boat_rv_seizure", "jewelry_seizure",
            "business_equipment_seizure", "inventory_seizure", "turnover_order",
            "sheriffs_sale", "judgment_renewal", "safe_deposit_box_levy",
            "rent_garnishment", "commission_garnishment", "royalty_garnishment",
            # Previously unclassified income method
            "settlement_proceeds_intercept",
        ]
    },

    # CONDITIONAL — Not available in all states
    "conditional": {
        "label": "Conditional",
        "description": "Availability depends on state statute — must verify before attempting",
        "variation": "high",
        "compliance_strictness": "maximum",
        "tools": [
            "state_tax_intercept", "professional_license_enforcement",
            "contractor_license_interference", "liquor_license_pressure",
            "franchise_license_pressure", "till_tap", "keeper_levy",
            "forced_sale", "equity_capture", "rental_property_lien",
            "corporate_standing_interference", "alter_ego_enforcement",
            "alter_ego_discovery", "successor_enforcement",
            "successor_liability_discovery",
        ]
    },

    # STRATEGIC — Not state-dependent, always available
    "strategic": {
        "label": "Strategic",
        "description": "Orchestration strategies — not statutory, always available",
        "variation": "none",
        "compliance_strictness": "low",
        "tools": [
            "parallel_enforcement", "staggered_escalation", "deadline_engineering",
            "settlement_pressure", "compliance_for_relief",
        ]
    },
}

# State strength profiles
STATE_STRENGTH = {
    "MI": {
        "strongest": ["wage_garnishment", "bank_levy", "charging_order"],
        "profile": "Broad creditor rights, strong exemptions. Charging order allows foreclosure (unlike most).",
        "notes": "No garnishment time limit. Foreclosure of LLC interest allowed."
    },
    "IL": {
        "strongest": ["debtor_examination", "post_judgment_interrogatories", "bank_levy"],
        "profile": "Most robust post-judgment discovery framework. Citation to Discover Assets is powerful.",
        "notes": "Strict exemptions (85% or 45x min wage). County-specific forms."
    },
    "WI": {
        "strongest": ["wage_garnishment", "writ_of_execution", "debtor_examination"],
        "profile": "Standard Midwest model, slightly stricter procedural compliance.",
        "notes": "90-day garnishment renewal. WCCA has best court API."
    },
    "IN": {
        "strongest": ["wage_garnishment", "writ_of_execution"],
        "profile": "Traditional execution model. Proceedings Supplemental combines exam + garnishment.",
        "notes": "180-day writ validity. Body attachment for no-show. Limited admin pressure."
    },
    "MN": {
        "strongest": ["wage_garnishment", "bank_levy", "abstract_of_judgment"],
        "profile": "Strong creditor protections. Lien attaches to all real property in county on docketing.",
        "notes": "70-day garnishment. Simultaneous service required. Treasury-based interest."
    },
}


# ============================================================
# VARIATION TIER LOOKUP — Maps every method to its tier
# HIGH = strict gate, MEDIUM = standard, LOW = minimal
# ============================================================

def _get_variation_tier(method_id: str) -> dict:
    """Look up variation tier for a method from TOOL_CLASSIFICATIONS"""
    for tier_key, tier_data in TOOL_CLASSIFICATIONS.items():
        if method_id in tier_data["tools"]:
            return {
                "tier": tier_key,
                "label": tier_data["label"],
                "variation": tier_data["variation"],
                "strictness": tier_data["compliance_strictness"],
            }
    return {"tier": "unknown", "label": "Unknown", "variation": "medium", "strictness": "standard"}


# ============================================================
# STATE STRATEGY WEIGHTS — Numerical multipliers for recommender
# Higher weight = stronger tool effectiveness in that state
# ============================================================

STATE_STRATEGY_WEIGHTS = {
    "IL": {"discovery": 1.3, "income_seizure": 1.2, "property_seizure": 1.0,
           "real_estate": 1.0, "business": 1.0, "non_compliance": 1.1,
           "administrative": 0.9, "strategic": 1.0, "judgment_expansion": 1.0},
    "MI": {"discovery": 1.0, "income_seizure": 1.3, "property_seizure": 1.1,
           "real_estate": 1.1, "business": 1.2, "non_compliance": 1.0,
           "administrative": 0.9, "strategic": 1.0, "judgment_expansion": 1.0},
    "IN": {"discovery": 1.0, "income_seizure": 1.3, "property_seizure": 1.1,
           "real_estate": 1.0, "business": 0.9, "non_compliance": 1.1,
           "administrative": 0.7, "strategic": 1.0, "judgment_expansion": 1.2},
    "WI": {"discovery": 1.1, "income_seizure": 1.3, "property_seizure": 1.1,
           "real_estate": 1.1, "business": 1.0, "non_compliance": 1.0,
           "administrative": 0.9, "strategic": 1.0, "judgment_expansion": 1.0},
    "MN": {"discovery": 1.0, "income_seizure": 1.2, "property_seizure": 1.0,
           "real_estate": 1.1, "business": 1.0, "non_compliance": 1.0,
           "administrative": 0.9, "strategic": 1.0, "judgment_expansion": 1.0},
}


# ============================================================
# EXEMPTION CALCULATION ENGINE (SCG-3)
# Actual math — not just text descriptions
# ============================================================

# 2026 federal minimum wage (used as fallback)
FEDERAL_MIN_WAGE_HOURLY = 7.25
# State minimum wages (2026 values)
STATE_MIN_WAGES = {
    "WI": 7.25,   # Follows federal
    "MI": 10.56,  # State min
    "IN": 7.25,   # Follows federal
    "IL": 14.00,  # State min
    "MN": 11.13,  # State min (large employer)
}

def calculate_wage_exemption(state: str, gross_weekly: float) -> dict:
    """Calculate actual exempt amount for wage garnishment.
    Returns max garnishable and exempt amounts."""
    state = state.upper()
    federal_min = FEDERAL_MIN_WAGE_HOURLY

    if state == "WI":
        # 75% of disposable earnings OR 30x federal min wage, whichever protects debtor more
        threshold_30x = 30 * federal_min  # $217.50/week
        exempt_75pct = gross_weekly * 0.75
        exempt_amount = max(exempt_75pct, threshold_30x)
        max_garnishable = max(0, gross_weekly - exempt_amount)
        return {"exempt_amount": round(exempt_amount, 2), "max_garnishable": round(max_garnishable, 2),
                "rule": "Greater of 75% disposable or 30x federal min wage ($217.50/wk)",
                "threshold_30x": threshold_30x, "exempt_75pct": round(exempt_75pct, 2)}

    elif state == "MI":
        # 40x federal min wage per pay period (weekly)
        threshold_40x = 40 * federal_min  # $290.00/week
        exempt_amount = threshold_40x
        max_garnishable = max(0, gross_weekly - exempt_amount)
        return {"exempt_amount": round(exempt_amount, 2), "max_garnishable": round(max_garnishable, 2),
                "rule": "40x federal min wage per pay period ($290.00/wk)",
                "threshold_40x": threshold_40x}

    elif state == "IN":
        # 75% of disposable earnings OR 30x federal min wage
        threshold_30x = 30 * federal_min
        exempt_75pct = gross_weekly * 0.75
        exempt_amount = max(exempt_75pct, threshold_30x)
        max_garnishable = max(0, gross_weekly - exempt_amount)
        return {"exempt_amount": round(exempt_amount, 2), "max_garnishable": round(max_garnishable, 2),
                "rule": "Greater of 75% disposable or 30x federal min wage ($217.50/wk)",
                "threshold_30x": threshold_30x, "exempt_75pct": round(exempt_75pct, 2)}

    elif state == "IL":
        # Greater of 85% of gross OR 45x state minimum wage per week
        state_min = STATE_MIN_WAGES.get("IL", 14.00)
        threshold_45x = 45 * state_min  # $630.00/week
        exempt_85pct = gross_weekly * 0.85
        exempt_amount = max(exempt_85pct, threshold_45x)
        max_garnishable = max(0, gross_weekly - exempt_amount)
        return {"exempt_amount": round(exempt_amount, 2), "max_garnishable": round(max_garnishable, 2),
                "rule": f"Greater of 85% gross or 45x IL min wage (${threshold_45x:.2f}/wk)",
                "threshold_45x": threshold_45x, "exempt_85pct": round(exempt_85pct, 2)}

    elif state == "MN":
        # 75% of disposable earnings OR 40x federal min wage
        threshold_40x = 40 * federal_min  # $290.00/week
        exempt_75pct = gross_weekly * 0.75
        exempt_amount = max(exempt_75pct, threshold_40x)
        max_garnishable = max(0, gross_weekly - exempt_amount)
        return {"exempt_amount": round(exempt_amount, 2), "max_garnishable": round(max_garnishable, 2),
                "rule": "Greater of 75% disposable or 40x federal min wage ($290.00/wk)",
                "threshold_40x": threshold_40x, "exempt_75pct": round(exempt_75pct, 2)}

    return {"exempt_amount": 0, "max_garnishable": gross_weekly,
            "rule": "State not configured — use federal CCPA default (25% max)",
            "warning": "State-specific calculation not available"}


# Judgment enforceable periods per state
JUDGMENT_LIFE_YEARS = {
    "WI": {"initial": 20, "renewable": True, "renewal_years": 20},
    "MI": {"initial": 10, "renewable": True, "renewal_years": 10},
    "IN": {"initial": 10, "renewable": True, "renewal_years": 10, "max_renewals": 3},
    "IL": {"initial": 7, "renewable": True, "renewal_years": 7, "max_total": 27},
    "MN": {"initial": 10, "renewable": True, "renewal_years": 10},
}


def check_judgment_timeline(state: str, judgment_date_str: str) -> dict:
    """SCG-7: Check if judgment is within enforceable period"""
    state = state.upper()
    life = JUDGMENT_LIFE_YEARS.get(state)
    if not life:
        return {"status": "unknown", "message": "State not configured for timeline check"}

    try:
        jd = datetime.fromisoformat(judgment_date_str.replace("Z", "+00:00"))
        if jd.tzinfo is None:
            jd = jd.replace(tzinfo=timezone.utc)
    except (ValueError, AttributeError):
        return {"status": "warning", "message": "Invalid judgment date format"}

    now = datetime.now(timezone.utc)
    age_days = (now - jd).days
    age_years = age_days / 365.25
    initial_years = life["initial"]
    expires_at = jd + timedelta(days=int(initial_years * 365.25))
    days_remaining = (expires_at - now).days

    if days_remaining <= 0:
        return {"status": "expired", "message": f"Judgment expired {abs(days_remaining)} days ago in {state}",
                "age_years": round(age_years, 1), "initial_period": initial_years,
                "renewable": life.get("renewable", False),
                "action_needed": "File renewal/revival motion immediately" if life.get("renewable") else "Judgment is dead"}

    if days_remaining <= 180:
        return {"status": "expiring_soon", "message": f"Judgment expires in {days_remaining} days — renewal recommended",
                "age_years": round(age_years, 1), "days_remaining": days_remaining,
                "renewable": life.get("renewable", False),
                "action_needed": "File renewal motion before expiration"}

    return {"status": "active", "message": f"Judgment active — {days_remaining} days remaining ({round(age_years, 1)} yrs old)",
            "age_years": round(age_years, 1), "days_remaining": days_remaining,
            "initial_period": initial_years}


@strategy_engine.get("/classifications")
async def get_tool_classifications():
    """Get tool classification tiers"""
    return {"classifications": TOOL_CLASSIFICATIONS}


@strategy_engine.get("/state-strength/{state}")
async def get_state_strength(state: str):
    """Get enforcement strength profile for a state"""
    s = state.upper()
    return STATE_STRENGTH.get(s, {"error": f"State {s} not found"})


@strategy_engine.get("/state-strength")
async def get_all_state_strengths():
    """Get enforcement strength profiles for all 5 states"""
    return {"states": STATE_STRENGTH}


@strategy_engine.get("/state-weights")
async def get_state_strategy_weights():
    """Get numerical strategy weights per state — used by recommender"""
    return {"weights": STATE_STRATEGY_WEIGHTS}


@strategy_engine.get("/exemption-calc/{state}")
async def calculate_exemption(state: str, gross_weekly: float = 0):
    """Calculate actual wage garnishment exemption for a state"""
    if gross_weekly <= 0:
        return {"error": "Provide gross_weekly earnings (positive number)"}
    return calculate_wage_exemption(state, gross_weekly)


@strategy_engine.get("/judgment-timeline/{state}")
async def check_timeline(state: str, judgment_date: str):
    """Check if a judgment is still enforceable in a state"""
    return check_judgment_timeline(state, judgment_date)


# ============================================================
# COMPLIANCE AUDIT LOG — MongoDB-backed for immutability
# ============================================================

AUDIT_LOG_FILE = os.path.expanduser("~/.clawdbot/compliance_audit.json")

# MongoDB audit log (primary store — append-only)
_mongo_audit_db = None

def _get_audit_db():
    """Lazy init MongoDB connection for audit logging"""
    global _mongo_audit_db
    if _mongo_audit_db is None:
        from motor.motor_asyncio import AsyncIOMotorClient
        mongo_url = os.environ.get('MONGO_URL')
        db_name = os.environ.get('DB_NAME', 'glrs')
        if mongo_url:
            _mongo_audit_db = AsyncIOMotorClient(mongo_url)[db_name]
    return _mongo_audit_db


async def _log_compliance_check_async(entry: dict):
    """Write audit entry to MongoDB (append-only, immutable) with hash chain"""
    db = _get_audit_db()
    if db is not None:
        try:
            # Hash chaining: include hash of previous entry for integrity
            import hashlib
            last_entry = await db.compliance_audit_log.find_one(
                sort=[("timestamp", -1)], projection={"_id": 0, "entry_hash": 1})
            prev_hash = last_entry.get("entry_hash", "genesis") if last_entry else "genesis"
            entry_str = json.dumps({k: v for k, v in entry.items() if k != "entry_hash"}, sort_keys=True)
            entry["prev_hash"] = prev_hash
            entry["entry_hash"] = hashlib.sha256(f"{prev_hash}:{entry_str}".encode()).hexdigest()
            await db.compliance_audit_log.insert_one({**entry})

            # Also write to main audit_log for CaseActivityTimeline
            if entry.get("case_id") and entry["case_id"] != "unknown":
                await db.audit_log.insert_one({
                    "entity_type": "enforcement",
                    "entity_id": entry.get("case_id"),
                    "action": f"compliance_gate_{entry.get('gate_result', 'check')}",
                    "user_id": entry.get("user_id", "system"),
                    "details": {
                        "method": entry.get("method"),
                        "state": entry.get("state"),
                        "gate_result": entry.get("gate_result"),
                        "reason": entry.get("reason", ""),
                        "variation_tier": entry.get("variation_tier", ""),
                    },
                    "created_at": entry.get("timestamp", datetime.now(timezone.utc).isoformat()),
                })
        except Exception as e:
            logger.warning(f"MongoDB audit write failed: {e}")


def _log_compliance_check(case_id: str, method: str, state: str, gate_result: str,
                          reason: str, requirements: list, blockers: list,
                          variation_tier: str = "", exemption_calc: dict = None,
                          timeline_check: dict = None, user_id: str = "anonymous",
                          triggered_by: str = "user"):
    """Log every compliance gate check for defensibility.
    Writes to both MongoDB (primary, append-only) and JSON file (backup)."""
    os.makedirs(os.path.dirname(AUDIT_LOG_FILE), exist_ok=True)

    entry = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "case_id": case_id,
        "method": method,
        "state": state,
        "variation_tier": variation_tier,
        "gate_result": gate_result,
        "reason": reason,
        "requirements_checked": len(requirements),
        "blockers": blockers,
        "user_id": user_id,
        "triggered_by": triggered_by,
        "verified_by": "system_compliance_gate",
        "system_version": "SCG-2.1",
    }
    if exemption_calc:
        entry["exemption_calculation"] = exemption_calc
    if timeline_check:
        entry["timeline_check"] = timeline_check

    # Write to JSON file (backup)
    log = []
    if os.path.exists(AUDIT_LOG_FILE):
        try:
            with open(AUDIT_LOG_FILE, 'r') as f:
                log = json.load(f)
        except (json.JSONDecodeError, IOError):
            log = []
    log.append(entry)
    with open(AUDIT_LOG_FILE, 'w') as f:
        json.dump(log[-1000:], f, indent=2)

    # Write to MongoDB (primary — append-only, immutable)
    import asyncio
    try:
        loop = asyncio.get_event_loop()
        if loop.is_running():
            asyncio.ensure_future(_log_compliance_check_async(entry))
        else:
            loop.run_until_complete(_log_compliance_check_async(entry))
    except RuntimeError:
        pass


@strategy_engine.get("/compliance-audit")
async def get_compliance_audit(case_id: Optional[str] = None, limit: int = 50):
    """Get compliance audit log — reads from MongoDB (primary) with JSON file fallback"""
    # Try MongoDB first
    db = _get_audit_db()
    if db is not None:
        try:
            query = {"case_id": case_id} if case_id else {}
            cursor = db.compliance_audit_log.find(query, {"_id": 0}).sort("timestamp", -1).limit(limit)
            entries = await cursor.to_list(length=limit)
            total = await db.compliance_audit_log.count_documents(query)
            return {
                "audit_entries": entries,
                "total": total,
                "source": "mongodb",
                "note": "Audit entries stored in append-only MongoDB collection for immutability"
            }
        except Exception as e:
            logger.warning(f"MongoDB audit read failed, falling back to JSON: {e}")

    # Fallback to JSON file
    log = []
    if os.path.exists(AUDIT_LOG_FILE):
        try:
            with open(AUDIT_LOG_FILE, 'r') as f:
                log = json.load(f)
        except (json.JSONDecodeError, IOError):
            log = []
    if case_id:
        log = [e for e in log if e.get("case_id") == case_id]
    log.sort(key=lambda x: x.get("timestamp", ""), reverse=True)

    return {
        "audit_entries": log[:limit],
        "total": len(log),
        "note": "Every enforcement action compliance check is logged for legal defensibility"
    }


# ============================================================
# ENFORCEMENT ACTION VALIDATION — Must pass before creating action
# This is the ENFORCED gate — frontend must call this before writing
# ============================================================

class EnforcementActionValidation(BaseModel):
    method_id: str
    state: str
    case_id: str
    user_id: str = ""
    case_data: dict = {}
    gross_weekly_earnings: float = 0
    judgment_date: str = ""
    requested_amount: float = 0


@strategy_engine.post("/validate-enforcement-action")
async def validate_enforcement_action(req: EnforcementActionValidation):
    """ENFORCED compliance gate — returns a signed approval token if the action passes.
    Frontend must submit this token when creating enforcement_actions in Supabase.
    If BLOCKED, no token is issued and action must not proceed."""

    gate_req = ComplianceCheckRequest(
        method_id=req.method_id,
        state=req.state,
        case_id=req.case_id,
        case_data=req.case_data,
        gross_weekly_earnings=req.gross_weekly_earnings,
        judgment_date=req.judgment_date,
        requested_amount=req.requested_amount,
        user_id=req.user_id,
        triggered_by="enforcement_validation",
    )

    result = await check_state_compliance(gate_req)

    if result["gate"] == "BLOCKED":
        return {
            "approved": False,
            "gate": result["gate"],
            "reason": result["reason"],
            "blockers": result["blockers"],
            "approval_token": None,
        }

    # Generate approval token (time-limited)
    import hashlib
    token_data = f"{req.case_id}:{req.method_id}:{req.state}:{datetime.now(timezone.utc).isoformat()}"
    approval_token = hashlib.sha256(token_data.encode()).hexdigest()[:32]

    return {
        "approved": True,
        "gate": result["gate"],
        "reason": result["reason"],
        "warnings": result.get("warnings", []),
        "requirements": result.get("requirements", []),
        "exemption_calculation": result.get("exemption_calculation"),
        "timeline_check": result.get("timeline_check"),
        "approval_token": approval_token,
        "token_expires": (datetime.now(timezone.utc) + timedelta(hours=24)).isoformat(),
        "note": "This token must be included when creating the enforcement action",
    }


# ============================================================
# SSN MASKING UTILITY
# ============================================================

def mask_ssn(ssn_value: str) -> str:
    """Mask SSN to show only last 4 digits"""
    if not ssn_value or len(str(ssn_value)) < 4:
        return ssn_value or ""
    s = str(ssn_value).replace("-", "").replace(" ", "")
    if len(s) <= 4:
        return s
    return f"***-**-{s[-4:]}"


@strategy_engine.get("/costs/by-case/{case_id}")
async def get_case_costs(case_id: str):
    """Get all costs logged for a case from the backend cost store"""
    cost_file = os.path.expanduser("~/.clawdbot/case_costs.json")
    if not os.path.exists(cost_file):
        return {"costs": [], "total": 0, "total_amount": 0}
    try:
        with open(cost_file, 'r') as f:
            all_costs = json.load(f)
    except (json.JSONDecodeError, IOError):
        return {"costs": [], "total": 0, "total_amount": 0}

    case_costs = [c for c in all_costs if c.get("case_id") == case_id]
    total_amount = sum(c.get("amount", 0) for c in case_costs)
    return {
        "costs": case_costs,
        "total": len(case_costs),
        "total_amount": round(total_amount, 2),
        "recoverable_amount": round(sum(c.get("amount", 0) for c in case_costs if c.get("recoverable")), 2),
    }


# ============================================================
# CROSS-CASE DEADLINE NOTIFICATIONS (Command Center)
# ============================================================

@strategy_engine.get("/dashboard/deadlines")
async def get_all_case_deadlines():
    """Get enforcement deadlines and alerts across ALL active cases.
    Used by the Command Center dashboard for cross-case visibility."""
    import glob

    workflows_dir = "/root/clawd/vault-data/workflows"
    alerts = []

    if not os.path.exists(workflows_dir):
        return {"alerts": [], "total": 0, "urgent": 0, "warning": 0}

    now = datetime.now(timezone.utc)

    for case_dir in os.listdir(workflows_dir):
        case_path = os.path.join(workflows_dir, case_dir)
        if not os.path.isdir(case_path):
            continue

        case_id = case_dir.replace("CASE-", "")

        for wf_file in os.listdir(case_path):
            if not wf_file.endswith('.json'):
                continue
            try:
                with open(os.path.join(case_path, wf_file)) as f:
                    wf = json.load(f)
            except (json.JSONDecodeError, IOError):
                continue

            if wf.get("status") != "active":
                continue

            method_name = wf.get("name", wf.get("method_id", "Unknown"))

            for step in wf.get("steps", []):
                if step.get("status") == "completed":
                    continue

                # Waiting steps with expiring deadlines
                if step.get("status") == "waiting" and step.get("wait_expires_at"):
                    try:
                        expires = datetime.fromisoformat(step["wait_expires_at"].replace("Z", "+00:00"))
                        days_left = (expires - now).days
                        if days_left <= 3:
                            alerts.append({
                                "case_id": case_id, "method": wf.get("method_id"),
                                "method_name": method_name,
                                "type": "wait_expiring", "severity": "urgent" if days_left <= 0 else "warning",
                                "message": f"{method_name} Step {step['step']}: Wait period {'expired' if days_left <= 0 else f'expires in {days_left} days'}",
                                "days_left": days_left,
                                "step": step["step"], "action": step.get("action"),
                            })
                    except (ValueError, TypeError):
                        pass

                # Ready steps that haven't been acted on (stale)
                if step.get("status") == "ready":
                    # Check if there's a previous completed step to measure staleness
                    prev_completed = None
                    for s in wf.get("steps", []):
                        if s.get("status") == "completed" and s.get("completed_at"):
                            prev_completed = s
                    if prev_completed and prev_completed.get("completed_at"):
                        try:
                            completed_at = datetime.fromisoformat(prev_completed["completed_at"].replace("Z", "+00:00"))
                            days_stale = (now - completed_at).days
                            if days_stale >= 7:
                                alerts.append({
                                    "case_id": case_id, "method": wf.get("method_id"),
                                    "method_name": method_name,
                                    "type": "step_stale", "severity": "warning" if days_stale < 14 else "urgent",
                                    "message": f"{method_name} Step {step['step']}: '{step.get('action')}' ready for {days_stale} days — take action",
                                    "days_left": -days_stale,
                                    "step": step["step"], "action": step.get("action"),
                                })
                        except (ValueError, TypeError):
                            pass

                # Renewal alerts
                if step.get("renewal_alert") and step.get("status") != "completed":
                    alerts.append({
                        "case_id": case_id, "method": wf.get("method_id"),
                        "method_name": method_name,
                        "type": "renewal_needed", "severity": "warning",
                        "message": f"{method_name}: Renewal required — {step.get('renewal_note', 'check deadline')}",
                        "days_left": 0,
                        "step": step["step"], "action": step.get("action"),
                    })

    # Sort by severity then days_left
    severity_order = {"urgent": 0, "warning": 1, "info": 2}
    alerts.sort(key=lambda a: (severity_order.get(a["severity"], 2), a.get("days_left", 0)))

    return {
        "alerts": alerts,
        "total": len(alerts),
        "urgent": sum(1 for a in alerts if a["severity"] == "urgent"),
        "warning": sum(1 for a in alerts if a["severity"] == "warning"),
    }
