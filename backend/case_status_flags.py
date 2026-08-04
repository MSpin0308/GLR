"""Case Status Flags — Trackable enforcement prerequisite flags.

These bridge the gap between data model fields and enforcement method prerequisites.
Prerequisites like 'debtor_is_business', 'court_order_violated' are status conditions,
not data fields. This module tracks them per case.

The enforcement readiness engine checks BOTH:
1. Data model fields (employer_name, bank_name, etc.)
2. Status flags (employer_verified, bank_verified, etc.)
"""

import os
import json
import logging
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter
from pydantic import BaseModel

logger = logging.getLogger(__name__)

case_status_api = APIRouter(prefix="/api/glrs/case-status")

STATUS_FLAGS_FILE = os.path.expanduser("~/.clawdbot/case_status_flags.json")

# ============================================================
# CASE STATUS FLAG DEFINITIONS
# ============================================================

CASE_STATUS_FLAG_DEFINITIONS = {
    # Identity & Service
    "identity_confirmed": {"label": "Identity Confirmed", "category": "identity",
        "description": "Debtor identity positively confirmed via multiple sources"},
    "service_completed": {"label": "Service Completed", "category": "identity",
        "description": "Debtor has been properly served with process"},
    "address_confirmed": {"label": "Address Confirmed", "category": "identity",
        "description": "Current address verified through independent source"},

    # Discovery Status
    "debtor_exam_order_obtained": {"label": "Debtor Exam Order Obtained", "category": "discovery",
        "description": "Court has issued order for debtor examination"},
    "debtor_exam_completed": {"label": "Debtor Exam Completed", "category": "discovery",
        "description": "Debtor examination has been conducted"},
    "discovery_served": {"label": "Discovery Served", "category": "discovery",
        "description": "Discovery requests have been served on debtor"},
    "discovery_response_received": {"label": "Discovery Response Received", "category": "discovery",
        "description": "Debtor has responded to discovery requests"},
    "court_order_violated": {"label": "Court Order Violated", "category": "discovery",
        "description": "Debtor has violated a court order (basis for contempt)"},
    "noncompliance_documented": {"label": "Noncompliance Documented", "category": "discovery",
        "description": "Debtor noncompliance with court orders is documented"},
    "debtor_failed_to_appear": {"label": "Debtor Failed to Appear", "category": "discovery",
        "description": "Debtor failed to appear for court-ordered examination"},

    # Enforcement Readiness — Verified Data
    "employer_verified": {"label": "Employer Verified", "category": "readiness",
        "description": "Current employer confirmed (unlocks wage garnishment)",
        "unlocks": ["wage_garnishment", "earnings_garnishment_1099"]},
    "bank_verified": {"label": "Bank Account Verified", "category": "readiness",
        "description": "Bank account confirmed (unlocks bank levy)",
        "unlocks": ["bank_levy", "repeated_bank_levy", "safe_deposit_box_levy"]},
    "real_property_verified": {"label": "Real Property Verified", "category": "readiness",
        "description": "Real property ownership confirmed (unlocks liens/execution)",
        "unlocks": ["judgment_lien_real_property", "forced_sale", "equity_capture", "writ_of_execution"]},
    "personal_property_verified": {"label": "Personal Property Verified", "category": "readiness",
        "description": "Personal property identified (unlocks seizure)",
        "unlocks": ["personal_property_levy", "vehicle_seizure", "boat_rv_seizure", "sheriffs_sale"]},
    "business_verified": {"label": "Business Entity Verified", "category": "readiness",
        "description": "Business ownership/operation confirmed (unlocks business tools)",
        "unlocks": ["charging_order", "till_tap", "keeper_levy", "accounts_receivable_garnishment",
                    "ucc1_filing", "corporate_standing_interference"]},
    "llc_interest_verified": {"label": "LLC Interest Verified", "category": "readiness",
        "description": "LLC/partnership membership interest confirmed",
        "unlocks": ["charging_order"]},
    "receivables_verified": {"label": "Receivables Verified", "category": "readiness",
        "description": "Accounts receivable / income streams confirmed",
        "unlocks": ["accounts_receivable_garnishment", "assignment_orders", "third_party_debt_garnishment"]},
    "vehicles_verified": {"label": "Vehicles Verified", "category": "readiness",
        "description": "Vehicle ownership confirmed with identifying details",
        "unlocks": ["vehicle_seizure"]},

    # Enforcement History
    "previous_levy_on_file": {"label": "Previous Levy on File", "category": "history",
        "description": "A previous levy has been filed (enables repeated levy)"},
    "judgment_lien_filed": {"label": "Judgment Lien Filed", "category": "history",
        "description": "Judgment lien recorded against property"},
    "property_seized": {"label": "Property Seized", "category": "history",
        "description": "Property has been seized by sheriff"},
    "alter_ego_discovery_complete": {"label": "Alter Ego Discovery Complete", "category": "history",
        "description": "Veil-piercing discovery is complete"},
    "successor_identified": {"label": "Successor Identified", "category": "history",
        "description": "Successor business entity identified"},

    # Debtor Classification
    "debtor_is_business": {"label": "Debtor is Business Entity", "category": "classification",
        "description": "Judgment debtor is a business (LLC/Corp/etc), not individual"},
    "debtor_has_business_interest": {"label": "Debtor Has Business Interest", "category": "classification",
        "description": "Individual debtor owns interest in LLC/partnership"},
    "debtor_has_license": {"label": "Debtor Has Professional License", "category": "classification",
        "description": "Debtor holds a professional/business license"},
    "third_party_identified": {"label": "Third Party Identified", "category": "classification",
        "description": "A relevant third party has been identified for subpoena"},
    "income_source_identified": {"label": "Income Source Identified", "category": "classification",
        "description": "A non-wage income source has been identified"},
    "debtor_in_different_state": {"label": "Debtor in Different State", "category": "classification",
        "description": "Debtor located in different state than judgment (domestication needed)"},
}

# Map: enforcement method → required status flags
METHOD_FLAG_REQUIREMENTS = {
    "wage_garnishment": ["employer_verified"],
    "earnings_garnishment_1099": ["employer_verified"],
    "bank_levy": ["bank_verified"],
    "repeated_bank_levy": ["bank_verified", "previous_levy_on_file"],
    "safe_deposit_box_levy": ["bank_verified"],
    "judgment_lien_real_property": ["real_property_verified"],
    "forced_sale": ["real_property_verified", "judgment_lien_filed"],
    "equity_capture": ["real_property_verified", "judgment_lien_filed"],
    "writ_of_execution": [],
    "personal_property_levy": ["personal_property_verified"],
    "vehicle_seizure": ["vehicles_verified"],
    "boat_rv_seizure": ["personal_property_verified"],
    "sheriffs_sale": ["property_seized"],
    "charging_order": ["business_verified"],
    "till_tap": ["business_verified"],
    "keeper_levy": ["business_verified"],
    "accounts_receivable_garnishment": ["receivables_verified"],
    "ucc1_filing": ["business_verified"],
    "alter_ego_enforcement": ["alter_ego_discovery_complete"],
    "successor_enforcement": ["successor_identified"],
    "motion_to_compel": ["discovery_served", "noncompliance_documented"],
    "civil_contempt": ["court_order_violated"],
    "bench_warrant": ["debtor_failed_to_appear"],
    "motion_for_sanctions": ["noncompliance_documented"],
    "coercive_monetary_sanctions": ["court_order_violated"],
    "judgment_domestication": ["debtor_in_different_state"],
    "subpoena_third_party": ["third_party_identified"],
    "assignment_orders": ["income_source_identified"],
    "rent_garnishment": ["real_property_verified"],
    "professional_license_enforcement": ["debtor_has_license"],
    "contractor_license_interference": ["debtor_has_license"],
    "liquor_license_pressure": ["debtor_has_license"],
    "franchise_license_pressure": ["debtor_has_license"],
    "deposition_business_officers": ["debtor_is_business"],
    "business_record_examination": ["debtor_is_business"],
    "corporate_standing_interference": ["debtor_is_business"],
    "settlement_pressure": ["debtor_is_business"],
    "ownership_interest_discovery": ["debtor_has_business_interest"],
}


def _load_flags():
    if not os.path.exists(STATUS_FLAGS_FILE):
        return {}
    try:
        with open(STATUS_FLAGS_FILE, 'r') as f:
            return json.load(f)
    except (json.JSONDecodeError, IOError):
        return {}


def _save_flags(data):
    os.makedirs(os.path.dirname(STATUS_FLAGS_FILE), exist_ok=True)
    with open(STATUS_FLAGS_FILE, 'w') as f:
        json.dump(data, f, indent=2)


def get_case_flags(case_id: str) -> dict:
    """Get all status flags for a case"""
    data = _load_flags()
    return data.get(case_id, {})


def check_method_flags(case_id: str, method_id: str) -> dict:
    """Check if a method's required flags are met for a case"""
    required = METHOD_FLAG_REQUIREMENTS.get(method_id, [])
    if not required:
        return {"met": True, "required": [], "missing": [], "method": method_id}

    flags = get_case_flags(case_id)
    missing = [f for f in required if not flags.get(f, {}).get("value")]
    return {
        "met": len(missing) == 0,
        "required": required,
        "missing": missing,
        "missing_labels": [CASE_STATUS_FLAG_DEFINITIONS.get(f, {}).get("label", f) for f in missing],
        "method": method_id,
    }


# ============================================================
# API ENDPOINTS
# ============================================================

@case_status_api.get("/flags/{case_id}")
async def get_flags(case_id: str):
    """Get all status flags for a case"""
    flags = get_case_flags(case_id)
    return {"case_id": case_id, "flags": flags, "total_set": sum(1 for v in flags.values() if v.get("value"))}


class SetFlagRequest(BaseModel):
    flag_id: str
    value: bool
    source: str = "admin"
    notes: str = ""
    user_id: str = ""


@case_status_api.post("/flags/{case_id}")
async def set_flag(case_id: str, req: SetFlagRequest):
    """Set a status flag for a case"""
    if req.flag_id not in CASE_STATUS_FLAG_DEFINITIONS:
        return {"error": f"Unknown flag: {req.flag_id}"}

    data = _load_flags()
    if case_id not in data:
        data[case_id] = {}

    data[case_id][req.flag_id] = {
        "value": req.value,
        "set_at": datetime.now(timezone.utc).isoformat(),
        "set_by": req.user_id or req.source,
        "source": req.source,
        "notes": req.notes,
    }
    _save_flags(data)

    # Check what this flag unlocks
    flag_def = CASE_STATUS_FLAG_DEFINITIONS.get(req.flag_id, {})
    unlocked = flag_def.get("unlocks", [])

    return {
        "ok": True,
        "case_id": case_id,
        "flag": req.flag_id,
        "value": req.value,
        "unlocked_methods": unlocked if req.value else [],
    }


@case_status_api.get("/flags/{case_id}/check/{method_id}")
async def check_flags_for_method(case_id: str, method_id: str):
    """Check if a method's required status flags are met"""
    return check_method_flags(case_id, method_id)


@case_status_api.get("/definitions")
async def get_flag_definitions():
    """Get all flag definitions with categories"""
    return {
        "definitions": CASE_STATUS_FLAG_DEFINITIONS,
        "method_requirements": METHOD_FLAG_REQUIREMENTS,
        "total_flags": len(CASE_STATUS_FLAG_DEFINITIONS),
        "total_methods_with_flags": len(METHOD_FLAG_REQUIREMENTS),
    }


# ============================================================
# STATE MAPPING RESEARCH QUEUE
# For agent-assisted research with admin approval workflow
# ============================================================

RESEARCH_QUEUE_FILE = os.path.expanduser("~/.clawdbot/state_mapping_research.json")


def _load_research_queue():
    if not os.path.exists(RESEARCH_QUEUE_FILE):
        return []
    try:
        with open(RESEARCH_QUEUE_FILE, 'r') as f:
            return json.load(f)
    except (json.JSONDecodeError, IOError):
        return []


def _save_research_queue(queue):
    os.makedirs(os.path.dirname(RESEARCH_QUEUE_FILE), exist_ok=True)
    with open(RESEARCH_QUEUE_FILE, 'w') as f:
        json.dump(queue, f, indent=2)


class ResearchDraftSubmission(BaseModel):
    method_id: str
    state: str
    authority_refs: list = []
    forms_refs: list = []
    filing_court_level: str = ""
    notice_requirements: str = ""
    service_requirements: str = ""
    waiting_periods_deadlines: str = ""
    exemptions_key: str = ""
    estimated_cost_band: str = ""
    risk_band: str = ""
    notes: str = ""
    research_confidence: float = 0.5
    researched_by: str = ""


@case_status_api.post("/research-queue/submit")
async def submit_research_draft(req: ResearchDraftSubmission):
    """Submit a research draft for a state mapping (agent or manual).
    Draft must be approved by admin before SCG allows execution."""
    queue = _load_research_queue()

    entry = {
        "id": f"rq_{req.method_id}_{req.state}_{int(datetime.now().timestamp())}",
        "method_id": req.method_id,
        "state": req.state.upper(),
        "status": "draft",
        "authority_refs": req.authority_refs,
        "forms_refs": req.forms_refs,
        "filing_court_level": req.filing_court_level,
        "notice_requirements": req.notice_requirements,
        "service_requirements": req.service_requirements,
        "waiting_periods_deadlines": req.waiting_periods_deadlines,
        "exemptions_key": req.exemptions_key,
        "estimated_cost_band": req.estimated_cost_band,
        "risk_band": req.risk_band,
        "notes": req.notes,
        "research_confidence": req.research_confidence,
        "researched_by": req.researched_by,
        "submitted_at": datetime.now(timezone.utc).isoformat(),
        "approved_at": None,
        "approved_by": None,
    }
    queue.append(entry)
    _save_research_queue(queue)

    return {"ok": True, "id": entry["id"], "status": "draft",
            "note": "Draft submitted. Admin must approve before SCG allows execution."}


@case_status_api.post("/research-queue/approve/{entry_id}")
async def approve_research_draft(entry_id: str, user_id: str = "admin"):
    """Admin approves a research draft — method becomes available in that state"""
    queue = _load_research_queue()
    entry = next((e for e in queue if e["id"] == entry_id), None)
    if not entry:
        return {"error": "Entry not found"}

    entry["status"] = "approved"
    entry["approved_at"] = datetime.now(timezone.utc).isoformat()
    entry["approved_by"] = user_id
    _save_research_queue(queue)

    return {"ok": True, "id": entry_id, "method": entry["method_id"],
            "state": entry["state"], "status": "approved"}


@case_status_api.get("/research-queue")
async def get_research_queue(status: Optional[str] = None):
    """Get research queue entries"""
    queue = _load_research_queue()
    if status:
        queue = [e for e in queue if e.get("status") == status]
    return {"entries": queue, "total": len(queue)}


# ============================================================
# AGENT RESEARCH SCHEDULER
# Seeds unmapped methods into the queue and triggers agent research
# ============================================================

# The Top 25 methods that should be fully mapped first
TOP_25_METHODS = [
    "debtor_examination", "post_judgment_interrogatories", "requests_for_production",
    "subpoena_debtor", "subpoena_third_party", "deposition_debtor",
    "subpoena_payment_processors", "motion_to_compel", "civil_contempt",
    "wage_garnishment", "bank_levy", "accounts_receivable_garnishment",
    "assignment_orders", "turnover_order",
    "writ_of_execution", "personal_property_levy", "vehicle_seizure",
    "sheriffs_sale", "forced_sale",
    "abstract_of_judgment", "judgment_lien_real_property", "rent_garnishment",
    "charging_order", "judgment_domestication", "judgment_renewal",
]

STATES = ["WI", "MI", "IN", "IL", "MN"]


@case_status_api.post("/research-queue/seed-unmapped")
async def seed_unmapped_methods():
    """Seed the research queue with all unmapped method+state combinations.
    Only adds entries that don't already exist in the queue."""
    from enforcement_registry import ENFORCEMENT_METHODS
    from strategy_engine import STATE_COMPLIANCE_RULES

    queue = _load_research_queue()
    existing = {(e["method_id"], e["state"]) for e in queue}

    added = 0
    for method in ENFORCEMENT_METHODS:
        method_id = method["id"]
        for state in STATES:
            # Skip if already in queue
            if (method_id, state) in existing:
                continue
            # Skip if already has detailed state rules
            if method_id in STATE_COMPLIANCE_RULES and state in STATE_COMPLIANCE_RULES[method_id]:
                continue
            # Skip if method has explicit states mapping with this state
            if method.get("states", {}).get(state, {}).get("available") is not None:
                continue

            is_top25 = method_id in TOP_25_METHODS
            queue.append({
                "id": f"rq_{method_id}_{state}_{int(datetime.now().timestamp())}_{added}",
                "method_id": method_id,
                "state": state,
                "status": "unmapped",
                "priority": "high" if is_top25 else "low",
                "authority_refs": [],
                "forms_refs": [],
                "filing_court_level": "",
                "notice_requirements": "",
                "service_requirements": "",
                "waiting_periods_deadlines": "",
                "exemptions_key": "",
                "estimated_cost_band": "",
                "risk_band": "",
                "notes": "",
                "research_confidence": 0,
                "researched_by": "",
                "submitted_at": datetime.now(timezone.utc).isoformat(),
                "approved_at": None,
                "approved_by": None,
            })
            added += 1

    _save_research_queue(queue)
    high_priority = sum(1 for e in queue if e.get("priority") == "high" and e.get("status") == "unmapped")
    return {
        "ok": True,
        "added": added,
        "total_queue": len(queue),
        "high_priority_unmapped": high_priority,
        "note": f"Seeded {added} unmapped method+state combinations. {high_priority} are Top 25 priority."
    }


@case_status_api.get("/research-queue/next")
async def get_next_research_item(priority: str = "high"):
    """Get the next unmapped item for an agent to research.
    Returns the highest priority unmapped entry."""
    queue = _load_research_queue()
    unmapped = [e for e in queue if e.get("status") == "unmapped"]

    if priority:
        priority_items = [e for e in unmapped if e.get("priority") == priority]
        if priority_items:
            return {"item": priority_items[0], "remaining": len(priority_items) - 1}

    if unmapped:
        return {"item": unmapped[0], "remaining": len(unmapped) - 1}

    return {"item": None, "remaining": 0, "note": "All methods mapped or in progress"}


@case_status_api.post("/research-queue/start-research/{entry_id}")
async def start_research(entry_id: str, agent_id: str = "research"):
    """Mark a queue entry as in-progress (agent is researching it)"""
    queue = _load_research_queue()
    entry = next((e for e in queue if e["id"] == entry_id), None)
    if not entry:
        return {"error": "Entry not found"}

    entry["status"] = "in_progress"
    entry["researched_by"] = agent_id
    entry["research_started_at"] = datetime.now(timezone.utc).isoformat()
    _save_research_queue(queue)

    return {"ok": True, "id": entry_id, "method": entry["method_id"],
            "state": entry["state"], "status": "in_progress"}


@case_status_api.get("/research-queue/stats")
async def get_research_stats():
    """Get research queue statistics"""
    queue = _load_research_queue()
    stats = {
        "total": len(queue),
        "unmapped": sum(1 for e in queue if e.get("status") == "unmapped"),
        "in_progress": sum(1 for e in queue if e.get("status") == "in_progress"),
        "draft": sum(1 for e in queue if e.get("status") == "draft"),
        "approved": sum(1 for e in queue if e.get("status") == "approved"),
        "high_priority_remaining": sum(1 for e in queue if e.get("status") == "unmapped" and e.get("priority") == "high"),
        "low_priority_remaining": sum(1 for e in queue if e.get("status") == "unmapped" and e.get("priority") == "low"),
    }
    coverage = stats["approved"] / max(stats["total"], 1) * 100
    stats["coverage_percent"] = round(coverage, 1)
    return stats
