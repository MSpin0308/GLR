"""Intelligence Bridge API — Connects Supabase data (client intake + intelligence)
to the enforcement readiness engine and compliance gate.

This is the data pipeline:
  Client Intake → Unified Profile → Enforcement Readiness → Strategy → Compliance Gate → Execution

Each field in the unified profile carries: value, source_type, confidence, last_verified
"""

import logging
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter
from pydantic import BaseModel

from debtor_data_model import (
    get_enforcement_readiness, get_missing_for_unlock, map_osint_to_enforcement,
    DEBTOR_DATA_FIELDS, CATEGORIES, OSINT_FIELDS, OSINT_CATEGORIES,
    THIRD_PARTY_SERVICES, INTAKE_LAYERS, UNLOCK_PATHS,
    get_fields_by_layer,
)

logger = logging.getLogger(__name__)

intelligence_bridge = APIRouter(prefix="/api/glrs/intelligence")


# ============================================================
# UNIFIED DEBTOR PROFILE BUILDER
# ============================================================

class UnifiedProfileRequest(BaseModel):
    """Build a unified debtor profile from all available data sources"""
    case_data: dict = {}           # From Supabase cases table (client intake)
    intelligence_leads: list = []  # From debtor_intelligence_leads (verified intel)
    debtor_assets: list = []       # From debtor_assets (verified assets)
    osint_findings: dict = {}      # From OSINT agent results
    third_party_data: dict = {}    # From Tracers/LexisNexis/WorkNumber
    debtor_profile: dict = {}      # From debtor_profiles table


def _build_unified_profile(req: UnifiedProfileRequest) -> dict:
    """Merge all data sources into one profile with per-field source tracking.
    Priority: third_party > court_discovery > intelligence_lead > osint > client"""

    profile = {}

    # Layer 1: Client intake (lowest priority — gets overwritten by better sources)
    client_mapping = {
        "full_legal_name": lambda c: c.get("debtor_name") or f"{c.get('debtor_first_name','')} {c.get('debtor_last_name','')}".strip(),
        "known_aliases": lambda c: c.get("debtor_aliases"),
        "date_of_birth": lambda c: c.get("debtor_dob"),
        "ssn_last4": lambda c: c.get("debtor_ssn_last4"),
        "ssn_full": lambda c: c.get("debtor_ssn_full"),
        "drivers_license": lambda c: c.get("debtor_dl_number"),
        "judgment_case_number": lambda c: c.get("court_case_number"),
        "court_name": lambda c: c.get("court_name"),
        "judgment_date": lambda c: c.get("judgment_date"),
        "judgment_amount": lambda c: c.get("original_judgment_amount"),
        "current_balance": lambda c: c.get("current_balance_owed") or c.get("original_judgment_amount"),
        "judgment_status": lambda c: c.get("status"),
        "current_address": lambda c: c.get("debtor_address_line1"),
        "county_of_residence": lambda c: c.get("debtor_county"),
        "state_of_residence": lambda c: c.get("debtor_state"),
        "employer_name": lambda c: c.get("employer_name"),
        "employer_address": lambda c: c.get("employer_address"),
        "employer_phone": lambda c: c.get("employer_phone"),
        "bank_name": lambda c: c.get("known_bank_name"),
        "military_status": lambda c: "active" if c.get("is_military_service_member") else ("none" if c.get("is_military_service_member") is False else None),
        "bankruptcy_history": lambda c: "yes" if c.get("has_bankruptcy_filing") else ("no" if c.get("has_bankruptcy_filing") is False else None),
        "vehicles": lambda c: c.get("vehicle_description") or c.get("vehicle_license_plate"),
        "business_legal_name": lambda c: c.get("debtor_business_name") if c.get("judgment_against_business") else None,
    }

    case = req.case_data
    for field_id, extractor in client_mapping.items():
        val = extractor(case)
        if val is not None and val != "":
            profile[field_id] = {
                "value": val,
                "source_type": "client",
                "source_detail": "Creditor intake form",
                "confidence": "medium",
                "last_verified": case.get("submitted_at") or datetime.now(timezone.utc).isoformat(),
            }

    # Layer 1b: Ultimate Debtor Questionnaire data (still client source)
    dp = req.debtor_profile or {}
    questionnaire_mapping = {
        "employer_name": "employer_name",
        "employer_address": "employer_address",
        "employer_phone": "employer_phone",
        "business_legal_name": "debtor_business_name",
        "business_address": "debtor_business_address",
        "business_phone": "debtor_business_phone",
        "business_website": "debtor_business_website",
        "entity_type": "debtor_business_type",
        "ein": "debtor_business_ein",
        "registered_agent": "debtor_registered_agent_name",
        "bank_name": "known_bank_name",
        "vehicles": "vehicle_description",
        "boats_rvs": "recreational_vehicles",
        "prior_addresses": "previous_addresses",
    }
    for field_id, dp_key in questionnaire_mapping.items():
        val = dp.get(dp_key)
        if val and (field_id not in profile):
            profile[field_id] = {
                "value": val, "source_type": "client",
                "source_detail": "Debtor questionnaire",
                "confidence": "medium",
                "last_verified": dp.get("address_last_verified_date") or dp.get("employment_last_verified_date"),
            }

    # Layer 2: OSINT findings (overwrites client if present)
    osint_mapped = map_osint_to_enforcement(req.osint_findings)
    for field_id, data in osint_mapped.items():
        existing = profile.get(field_id)
        if not existing or existing["confidence"] in ("low", "medium"):
            profile[field_id] = data

    # Layer 3: Verified intelligence leads (higher confidence)
    for lead in req.intelligence_leads:
        if lead.get("status") not in ("verified", "confirmed"):
            continue
        cat = (lead.get("category") or "").lower()
        data_json = lead.get("data_json") or {}
        source = lead.get("source") or "intelligence_lead"

        field_map = {
            "employment": {"employer_name": "employer_name", "employer_address": "address", "job_title": "job_title"},
            "bank": {"bank_name": "bank_name", "bank_branch": "branch"},
            "bank_account": {"bank_name": "bank_name", "bank_branch": "branch"},
            "property": {"property_address": "address", "property_value": "estimated_value"},
            "real_property": {"property_address": "address", "property_value": "estimated_value"},
            "vehicle": {"vehicles": "description"},
            "address": {"current_address": "address"},
            "business": {"business_legal_name": "business_name", "business_address": "address"},
        }

        for field_id, json_key in field_map.get(cat, {}).items():
            val = data_json.get(json_key)
            if val:
                profile[field_id] = {
                    "value": val, "source_type": "intelligence_lead",
                    "source_detail": source,
                    "confidence": "high",
                    "last_verified": lead.get("verified_at") or lead.get("created_at"),
                }

    # Layer 4: Verified debtor assets (high confidence)
    for asset in req.debtor_assets:
        if not asset.get("verified"):
            continue
        atype = (asset.get("asset_type") or "").lower()

        if atype == "employment":
            if asset.get("employer_name"):
                profile["employer_name"] = {"value": asset["employer_name"], "source_type": "verified_asset",
                    "source_detail": "Verified debtor asset", "confidence": "high",
                    "last_verified": asset.get("updated_at")}
        elif atype in ("bank_account", "bank"):
            if asset.get("bank_name"):
                profile["bank_name"] = {"value": asset["bank_name"], "source_type": "verified_asset",
                    "source_detail": "Verified debtor asset", "confidence": "high",
                    "last_verified": asset.get("updated_at")}
        elif atype in ("real_property", "property"):
            if asset.get("property_address") or asset.get("description"):
                profile["property_address"] = {"value": asset.get("property_address") or asset.get("description"),
                    "source_type": "verified_asset", "source_detail": "Verified debtor asset",
                    "confidence": "high", "last_verified": asset.get("updated_at")}
        elif atype == "vehicle":
            if asset.get("description"):
                profile["vehicles"] = {"value": asset["description"], "source_type": "verified_asset",
                    "source_detail": "Verified debtor asset", "confidence": "high",
                    "last_verified": asset.get("updated_at")}

    # Layer 5: Third-party data (highest confidence — overwrites everything)
    for field_id, val in req.third_party_data.items():
        if val and field_id in DEBTOR_DATA_FIELDS:
            profile[field_id] = {
                "value": val, "source_type": "third_party",
                "source_detail": "Third-party data service",
                "confidence": "high",
                "last_verified": datetime.now(timezone.utc).isoformat(),
            }

    return profile


# ============================================================
# API ENDPOINTS
# ============================================================

@intelligence_bridge.post("/unified-profile")
async def build_unified_profile(req: UnifiedProfileRequest):
    """Build a unified debtor intelligence profile from all sources.
    Returns per-field source tracking + enforcement readiness."""

    profile = _build_unified_profile(req)

    # Extract flat values for enforcement readiness calculation
    flat_fields = {k: v["value"] for k, v in profile.items()}

    readiness = get_enforcement_readiness(flat_fields)
    unlock_analysis = get_missing_for_unlock(flat_fields)

    # Source distribution
    source_counts = {"client": 0, "osint": 0, "intelligence_lead": 0,
                     "verified_asset": 0, "third_party": 0}
    confidence_counts = {"high": 0, "medium": 0, "low": 0}
    for field_data in profile.values():
        st = field_data.get("source_type", "unknown")
        if st in source_counts:
            source_counts[st] += 1
        conf = field_data.get("confidence", "medium")
        if conf in confidence_counts:
            confidence_counts[conf] += 1

    # Mask PII fields in response
    PII_FIELDS = {"ssn_full", "partial_account_number"}
    for field_id in PII_FIELDS:
        if field_id in profile and profile[field_id].get("value"):
            val = str(profile[field_id]["value"])
            if field_id == "ssn_full":
                clean = val.replace("-", "").replace(" ", "")
                profile[field_id]["value"] = f"***-**-{clean[-4:]}" if len(clean) >= 4 else "***"
                profile[field_id]["masked"] = True
            elif field_id == "partial_account_number":
                profile[field_id]["value"] = f"****{val[-4:]}" if len(val) >= 4 else "****"
                profile[field_id]["masked"] = True

    return {
        "profile": profile,
        "field_count": len(profile),
        "source_distribution": source_counts,
        "confidence_distribution": confidence_counts,
        "enforcement_readiness": readiness,
        "unlock_paths": unlock_analysis,
    }


@intelligence_bridge.post("/enforcement-readiness")
async def calculate_readiness_from_profile(req: UnifiedProfileRequest):
    """Calculate enforcement readiness from unified profile data"""
    profile = _build_unified_profile(req)
    flat_fields = {k: v["value"] for k, v in profile.items()}
    return get_enforcement_readiness(flat_fields)


@intelligence_bridge.get("/data-model")
async def get_full_data_model():
    """Get the complete data model with all fields, categories, layers, and OSINT fields"""
    return {
        "enforcement_fields": DEBTOR_DATA_FIELDS,
        "categories": CATEGORIES,
        "intake_layers": INTAKE_LAYERS,
        "unlock_paths": UNLOCK_PATHS,
        "osint_fields": OSINT_FIELDS,
        "osint_categories": OSINT_CATEGORIES,
        "third_party_services": THIRD_PARTY_SERVICES,
        "total_enforcement_fields": len(DEBTOR_DATA_FIELDS),
        "total_osint_fields": len(OSINT_FIELDS),
    }


@intelligence_bridge.get("/intake-layers")
async def get_intake_layers():
    """Get intake field requirements by layer"""
    layers = {}
    for layer_num, layer_def in INTAKE_LAYERS.items():
        fields = get_fields_by_layer(layer_num)
        layers[layer_num] = {
            **layer_def,
            "fields": fields,
            "field_count": len(fields),
        }
    return {"layers": layers}


@intelligence_bridge.get("/unlock-paths")
async def get_unlock_paths():
    """Get enforcement unlock path definitions"""
    return {"paths": UNLOCK_PATHS}


@intelligence_bridge.post("/gap-analysis")
async def run_gap_analysis(known_fields: dict):
    """Analyze what data is missing and recommend how to fill it.
    Returns: missing fields grouped by recommended source (OSINT vs third-party vs court)"""
    readiness = get_enforcement_readiness(known_fields)
    unlock_analysis = get_missing_for_unlock(known_fields)

    # Collect all missing critical fields
    all_missing = set()
    for b in readiness.get("blocked", []):
        all_missing.update(b.get("missing_critical", []))
    for c in readiness.get("conditional", []):
        all_missing.update(c.get("missing", []))

    # Categorize missing fields by recommended source
    osint_can_fill = {}
    third_party_can_fill = {}
    court_discovery_needed = []

    for field in all_missing:
        # Check OSINT coverage
        for osint_id, osint_def in OSINT_FIELDS.items():
            if field in osint_def.get("fills", []):
                if field not in osint_can_fill:
                    osint_can_fill[field] = []
                osint_can_fill[field].append({
                    "osint_field": osint_id,
                    "label": osint_def["label"],
                    "source": osint_def.get("osint_source"),
                })

        # Check third-party coverage
        for svc_id, svc in THIRD_PARTY_SERVICES.items():
            if field in svc["fills"]:
                if field not in third_party_can_fill:
                    third_party_can_fill[field] = []
                third_party_can_fill[field].append({
                    "service": svc_id,
                    "name": svc["name"],
                    "confidence": svc["confidence"],
                    "cost": svc["cost_range"],
                })

        # If nothing can fill it, court discovery is needed
        if field not in osint_can_fill and field not in third_party_can_fill:
            field_def = DEBTOR_DATA_FIELDS.get(field, {})
            court_discovery_needed.append({
                "field": field,
                "label": field_def.get("label", field),
                "discovery_methods": ["debtor_examination", "post_judgment_interrogatories"],
            })

    # Recommendations prioritized by cost-effectiveness
    recommendations = []
    if osint_can_fill:
        recommendations.append({
            "priority": 1, "source": "OSINT (Free)",
            "description": "Use agents to search public records and social media",
            "fields_fillable": len(osint_can_fill),
            "cost": "$0",
            "fields": {k: v for k, v in osint_can_fill.items()},
        })
    if third_party_can_fill:
        recommendations.append({
            "priority": 2, "source": "Third-Party Services (Paid)",
            "description": "Use Tracers, LexisNexis, or Work Number",
            "fields_fillable": len(third_party_can_fill),
            "cost": "Variable ($5-30 per search)",
            "fields": {k: v for k, v in third_party_can_fill.items()},
        })
    if court_discovery_needed:
        recommendations.append({
            "priority": 3, "source": "Court Discovery (Legal Process)",
            "description": "File debtor examination or interrogatories",
            "fields_fillable": len(court_discovery_needed),
            "cost": "Filing fees + service costs",
            "fields": court_discovery_needed,
        })

    return {
        "total_missing": len(all_missing),
        "osint_fillable": len(osint_can_fill),
        "third_party_fillable": len(third_party_can_fill),
        "court_discovery_needed": len(court_discovery_needed),
        "unlock_paths": unlock_analysis,
        "recommendations": recommendations,
        "enforcement_readiness": readiness.get("summary"),
    }


@intelligence_bridge.get("/third-party-services")
async def get_third_party_services():
    """Get available third-party data services and what they fill"""
    return {"services": THIRD_PARTY_SERVICES}
