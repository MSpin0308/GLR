"""GLRS Automation Glue — Research Pipeline + Cost Logging + Jurisdiction Intel"""

import os
import json
import asyncio
import logging
from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

logger = logging.getLogger(__name__)

automation_router = APIRouter(prefix="/api/glrs")

CLAWDBOT_WRAPPER = "/root/run_clawdbot.sh"
VAULT_DATA = "/root/clawd/vault-data"
CASES_ROOT = f"{VAULT_DATA}/cases"
FORMS_LIB = f"{VAULT_DATA}/forms-library"

# Standard fee schedule (internal AI cost → client-facing charge)
FEE_SCHEDULE = {
    "ai_research_suite": {"amount": 3.00, "recoverable": True, "description": "Public records search suite"},
    "ai_research_single": {"amount": 1.00, "recoverable": True, "description": "Individual OSINT search"},
    "ai_drafting": {"amount": 2.00, "recoverable": True, "description": "Document draft generation"},
    "ai_strategy": {"amount": 2.00, "recoverable": True, "description": "Enforcement strategy analysis"},
    "ai_form_fill": {"amount": 1.50, "recoverable": True, "description": "Court form auto-fill"},
    "skip_trace_paid": {"amount": 5.00, "recoverable": True, "description": "Paid skip trace processing fee"},
    "filing_fee": {"amount": 0, "recoverable": True, "description": "Court filing fee (pass-through)"},
    "service_fee": {"amount": 0, "recoverable": True, "description": "Process server fee (pass-through)"},
}

COST_LEDGER_FILE = os.path.expanduser("~/.clawdbot/case_costs.json")


def _load_costs():
    if not os.path.exists(COST_LEDGER_FILE):
        return []
    try:
        with open(COST_LEDGER_FILE, 'r') as f:
            return json.load(f)
    except:
        return []


def _save_costs(costs):
    os.makedirs(os.path.dirname(COST_LEDGER_FILE), exist_ok=True)
    with open(COST_LEDGER_FILE, 'w') as f:
        json.dump(costs[-1000:], f, indent=2)


def _log_cost(case_id: str, cost_type: str, amount: float, description: str,
              recoverable: bool = True, vendor: str = "internal_ai"):
    costs = _load_costs()
    entry = {
        "id": f"cost_{int(datetime.now().timestamp() * 1000)}",
        "case_id": case_id,
        "cost_type": cost_type,
        "amount": amount,
        "recoverable": recoverable,
        "vendor": vendor,
        "description": description,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    costs.append(entry)
    _save_costs(costs)
    return entry


async def _call_agent(message: str, agent: str, timeout: int = 45):
    """Call agent and return text response"""
    cmd = [CLAWDBOT_WRAPPER, "agent", "--message", message, "--agent", agent,
           "--thinking", "off", "--json"]
    try:
        process = await asyncio.create_subprocess_exec(
            *cmd, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE,
            env={**os.environ, "NO_COLOR": "1"})
        stdout, _ = await asyncio.wait_for(process.communicate(), timeout=timeout)
        text = stdout.decode('utf-8', errors='ignore').strip()
        json_start = text.find('{')
        json_end = text.rfind('}') + 1
        if json_start >= 0:
            result = json.loads(text[json_start:json_end])
            payloads = result.get("payloads", [])
            if payloads:
                return "\n".join(p.get("text", "") for p in payloads if p.get("text"))
        return text if not text.startswith('{') else ""
    except:
        return ""


# ============================================================
# PIPELINE 1: Research Auto-Search
# ============================================================

class ResearchRequest(BaseModel):
    case_id: str
    debtor_name: str
    judgment_state: str
    judgment_county: str
    known_info: dict = {}  # employer, address, ssn_last4, etc.


@automation_router.post("/research/auto-search")
async def auto_search(req: ResearchRequest):
    """Run the full OSINT research suite for a case"""
    case_dir = os.path.join(CASES_ROOT, f"CASE-{req.case_id}", "03_investigation")
    os.makedirs(case_dir, exist_ok=True)

    # Build search prompt from known info
    known_parts = [f"Debtor: {req.debtor_name}", f"Judgment State: {req.judgment_state}",
                   f"Judgment County: {req.judgment_county}"]
    for k, v in req.known_info.items():
        if v:
            known_parts.append(f"{k}: {v}")

    prompt = f"""Case {req.case_id} — Run public records OSINT search.
Known information:
{chr(10).join(known_parts)}

Search in this order:
1. Court records (judgment court)
2. Property/tax assessor records ({req.judgment_county} county, {req.judgment_state})
3. Secretary of State (business filings)
4. Employment indicators (public sources)
5. Social media profiles
6. Vehicle records (if publicly available)

For each search, report:
- What was found (structured)
- Confidence level (high/medium/low)
- Source citation
- What's still missing

Output as structured JSON with search_results array."""

    result = await _call_agent(prompt, "research", timeout=45)

    # Save results
    results_file = os.path.join(case_dir, f"osint_results_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json")
    with open(results_file, 'w') as f:
        json.dump({"case_id": req.case_id, "debtor": req.debtor_name,
                    "search_date": datetime.now(timezone.utc).isoformat(),
                    "raw_results": result}, f, indent=2)

    # Auto-log cost
    cost = _log_cost(req.case_id, "ai_research_suite", 3.00,
                     f"Public records search suite for {req.debtor_name}")

    return {
        "case_id": req.case_id,
        "results": result[:2000],
        "results_file": results_file,
        "cost_logged": cost,
        "next_step": "Review results on DebtorIntelligence page, then request enforcement analysis"
    }


# ============================================================
# PIPELINE 2: Enforcement Strategy
# ============================================================

class EnforcementRequest(BaseModel):
    case_id: str
    debtor_name: str
    debtor_type: str = "individual"
    judgment_state: str
    judgment_county: str
    judgment_amount: float
    known_assets: dict = {}


@automation_router.post("/enforcement/analyze")
async def analyze_enforcement(req: EnforcementRequest):
    """Run EnforcementPlanner analysis for a case"""
    assets_text = "\n".join(f"- {k}: {v}" for k, v in req.known_assets.items() if v)

    prompt = f"""Case {req.case_id} — Enforcement analysis.
Debtor: {req.debtor_name} ({req.debtor_type})
Jurisdiction: {req.judgment_state}/{req.judgment_county}
Judgment amount: ${req.judgment_amount:,.2f}
Known assets/info:
{assets_text or '- No confirmed assets yet'}

Classify all enforcement options as AVAILABLE NOW / CONDITIONALLY AVAILABLE / NOT AVAILABLE.
Output strict JSON with available_now, conditionally_available, not_available, recommended_next_actions."""

    result = await _call_agent(prompt, "enforcementplanner", timeout=45)

    # Save to case folder
    case_dir = os.path.join(CASES_ROOT, f"CASE-{req.case_id}", "04_decision")
    os.makedirs(case_dir, exist_ok=True)
    with open(os.path.join(case_dir, f"enforcement_analysis_{datetime.now().strftime('%Y%m%d')}.json"), 'w') as f:
        json.dump({"case_id": req.case_id, "analysis_date": datetime.now(timezone.utc).isoformat(),
                    "result": result}, f, indent=2)

    cost = _log_cost(req.case_id, "ai_strategy", 2.00,
                     f"Enforcement strategy analysis for {req.debtor_name}")

    return {"case_id": req.case_id, "analysis": result[:2000], "cost_logged": cost}


# ============================================================
# PIPELINE 3: Court Forms Lookup (Case-Driven + Cache)
# ============================================================

class FormsRequest(BaseModel):
    case_id: str
    state: str
    county: str
    action_type: str  # garnishment, levy, lien, renewal, debtor_exam


@automation_router.post("/court/forms-lookup")
async def forms_lookup(req: FormsRequest):
    """Lookup court forms for a specific enforcement action (cache-first)"""
    cache_dir = os.path.join(FORMS_LIB, req.state, req.county, req.action_type)
    cache_file = os.path.join(cache_dir, "index.json")

    # Check cache
    cache_hit = False
    if os.path.exists(cache_file):
        with open(cache_file, 'r') as f:
            cached = json.load(f)
        cache_date = cached.get("cached_at", "")
        if cache_date:
            from datetime import timedelta
            try:
                cached_dt = datetime.fromisoformat(cache_date.replace("Z", "+00:00"))
                if (datetime.now(timezone.utc) - cached_dt).days < 90:
                    cache_hit = True
            except:
                pass

    if cache_hit:
        # Copy to case folder
        case_forms_dir = os.path.join(CASES_ROOT, f"CASE-{req.case_id}", "05_enforcement", "court-forms", req.action_type)
        os.makedirs(case_forms_dir, exist_ok=True)
        import shutil
        shutil.copy2(cache_file, os.path.join(case_forms_dir, "forms.json"))
        return {"case_id": req.case_id, "cache_hit": True, "forms": cached, "cost": None}

    # Cache miss — ask CourtOps
    prompt = f"""Find official court forms for {req.action_type} in {req.county} County, {req.state}.
Search order: 1) Official court website 2) State judiciary repository 3) County clerk
Output strict JSON with: forms_found, requirements_checklist, confidence, source URLs."""

    result = await _call_agent(prompt, "courtops", timeout=45)

    # Cache the result
    os.makedirs(cache_dir, exist_ok=True)
    cache_data = {
        "state": req.state, "county": req.county, "action_type": req.action_type,
        "result": result, "cached_at": datetime.now(timezone.utc).isoformat(),
        "cache_valid_until": (datetime.now(timezone.utc) + __import__('datetime').timedelta(days=90)).isoformat()
    }
    with open(cache_file, 'w') as f:
        json.dump(cache_data, f, indent=2)

    # Copy to case folder
    case_forms_dir = os.path.join(CASES_ROOT, f"CASE-{req.case_id}", "05_enforcement", "court-forms", req.action_type)
    os.makedirs(case_forms_dir, exist_ok=True)
    with open(os.path.join(case_forms_dir, "forms.json"), 'w') as f:
        json.dump(cache_data, f, indent=2)

    cost = _log_cost(req.case_id, "ai_research_single", 1.00,
                     f"Court forms lookup: {req.action_type} in {req.county}, {req.state}")

    return {"case_id": req.case_id, "cache_hit": False, "forms": cache_data, "cost_logged": cost}


# ============================================================
# PIPELINE 4: Document Auto-Fill
# ============================================================

class DraftRequest(BaseModel):
    case_id: str
    document_type: str  # garnishment_cover, levy_instructions, sheriff_instructions, debtor_notice, etc.
    state: str
    county: str
    case_data: dict  # debtor_name, case_number, court_name, judgment_amount, etc.


@automation_router.post("/documents/auto-draft")
async def auto_draft(req: DraftRequest):
    """Generate a draft court document with auto-filled case data"""
    fields_text = "\n".join(f"- {k}: {v}" for k, v in req.case_data.items() if v)

    prompt = f"""Draft a {req.document_type} for {req.state}, {req.county} County.

Case data to auto-fill:
{fields_text}

Requirements:
1. Follow {req.state} pleading format (caption, spacing, headings)
2. Use [PLACEHOLDER] for any missing fields
3. Include all required statutory citations from {req.state} code
4. Mark as DRAFT at top and bottom
5. Include signature lines and notary blocks where required
6. For {req.document_type}, ensure all jurisdiction-specific requirements are met

Output the complete draft document text."""

    result = await _call_agent(prompt, "docforge", timeout=45)

    # Save draft
    drafts_dir = os.path.join(CASES_ROOT, f"CASE-{req.case_id}", "05_enforcement", "drafts")
    os.makedirs(drafts_dir, exist_ok=True)

    date_str = datetime.now().strftime('%Y%m%d')
    filename = f"{req.document_type}_{req.state}_{req.county}_{date_str}_DRAFT"
    draft_file = os.path.join(drafts_dir, f"{filename}.md")
    meta_file = os.path.join(drafts_dir, f"{filename}_meta.json")

    with open(draft_file, 'w') as f:
        f.write(result)

    meta = {
        "document_type": req.document_type,
        "jurisdiction": {"state": req.state, "county": req.county},
        "case_id": req.case_id,
        "case_data_used": list(req.case_data.keys()),
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "requires_human_review": True,
        "status": "DRAFT"
    }
    with open(meta_file, 'w') as f:
        json.dump(meta, f, indent=2)

    cost = _log_cost(req.case_id, "ai_drafting", 2.00,
                     f"Draft {req.document_type} for {req.county}, {req.state}")

    return {
        "case_id": req.case_id,
        "draft_file": draft_file,
        "meta_file": meta_file,
        "draft_preview": result[:1000],
        "cost_logged": cost,
        "requires_human_review": True
    }


# ============================================================
# Cost Ledger Endpoints
# ============================================================

@automation_router.get("/costs/{case_id}")
async def get_case_costs(case_id: str):
    """Get all costs for a specific case"""
    costs = _load_costs()
    case_costs = [c for c in costs if c.get("case_id") == case_id]
    total = sum(c.get("amount", 0) for c in case_costs)
    recoverable = sum(c.get("amount", 0) for c in case_costs if c.get("recoverable"))
    return {
        "case_id": case_id,
        "costs": case_costs,
        "total": round(total, 2),
        "recoverable": round(recoverable, 2),
        "non_recoverable": round(total - recoverable, 2)
    }


@automation_router.get("/costs")
async def get_all_costs(limit: int = 50):
    """Get recent costs across all cases"""
    costs = _load_costs()
    costs.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    total = sum(c.get("amount", 0) for c in costs)
    return {"costs": costs[:limit], "total_all_cases": round(total, 2), "entry_count": len(costs)}


@automation_router.post("/costs/manual")
async def add_manual_cost(case_id: str, cost_type: str, amount: float,
                          description: str, recoverable: bool = True, vendor: str = "manual"):
    """Manually add a cost entry (filing fees, service fees, etc.)"""
    entry = _log_cost(case_id, cost_type, amount, description, recoverable, vendor)
    return {"ok": True, "cost": entry}


@automation_router.get("/fee-schedule")
async def get_fee_schedule():
    """Get the standard fee schedule"""
    return {"fees": FEE_SCHEDULE}


# ============================================================
# PIPELINE 5: Pre-Assignment Verification (Public Records Only)
# ============================================================

class VerificationRequest(BaseModel):
    lead_id: str
    state: str
    county: str
    court_case_number: Optional[str] = None
    debtor_name: Optional[str] = None
    judgment_amount: Optional[float] = None


@automation_router.post("/verify/pre-assignment")
async def pre_assignment_verify(req: VerificationRequest):
    """Run public record verification on a lead BEFORE assignment.
    Legal boundary: only public records, no skip tracing, no FCRA-restricted data."""

    verification_checks = []

    # Step 1: Court record lookup (server-side tool, not LLM)
    court_result = None
    if req.court_case_number:
        try:
            import httpx
            api_url = "http://localhost:8001/api/tools/court/lookup"
            async with httpx.AsyncClient(timeout=20) as client:
                resp = await client.post(api_url, json={
                    "state": req.state, "county": req.county,
                    "case_number": req.court_case_number,
                    "requesting_agent": "research"
                })
                if resp.status_code == 200:
                    court_result = resp.json()
                    verification_checks.append({
                        "check": "COURT_RECORD_LOOKUP",
                        "status": court_result.get("status", "error"),
                        "court_system": court_result.get("court_system", ""),
                        "lookup_url": court_result.get("lookup_url", ""),
                        "instructions": court_result.get("instructions", "")
                    })
        except Exception as e:
            verification_checks.append({
                "check": "COURT_RECORD_LOOKUP",
                "status": "error",
                "message": str(e)
            })

    # Step 2: Ask Research agent for supplemental public records check
    checks = []

    # Build verification prompt
    prompt_parts = [
        f"Lead ID: {req.lead_id}",
        f"State: {req.state}, County: {req.county}",
    ]
    if req.court_case_number:
        prompt_parts.append(f"Court Case Number: {req.court_case_number}")
    if req.debtor_name:
        prompt_parts.append(f"Debtor Name: {req.debtor_name}")
    if req.judgment_amount:
        prompt_parts.append(f"Claimed Judgment Amount: ${req.judgment_amount:,.2f}")

    prompt = f"""PRE-ASSIGNMENT VERIFICATION (public records ONLY — no skip tracing, no FCRA data).

{chr(10).join(prompt_parts)}

Verify the following using ONLY public court records and public databases:

1. JUDGMENT EXISTS: Can you confirm this case number exists in {req.county} County, {req.state} courts?
2. JUDGMENT STATUS: Is it active, satisfied, discharged, or expired?
3. JUDGMENT AMOUNT: Does the claimed amount match public records?
4. BANKRUPTCY CHECK: Any public bankruptcy filings for this debtor name? (PACER)
5. PROPERTY CHECK: Any property records for this debtor in {req.county} County? (county assessor)
6. BUSINESS FILINGS: Any business filings for this debtor? (Secretary of State)

For each check, respond with:
- status: "verified" | "unverified" | "concern" | "not_available"
- details: what you found
- source: where you looked

IMPORTANT: Do NOT run skip traces, credit checks, or employment searches. Public records only.

Output as JSON with a "checks" array and an overall "recommendation": "approve" | "review" | "reject"."""

    result = await _call_agent(prompt, "research", timeout=45)

    # Parse and structure the verification
    verification = {
        "lead_id": req.lead_id,
        "state": req.state,
        "county": req.county,
        "court_case_number": req.court_case_number,
        "verification_type": "pre_assignment",
        "legal_boundary": "public_records_only",
        "result": result[:3000],
        "verified_at": datetime.now(timezone.utc).isoformat()
    }

    # Save verification result
    verifications_file = os.path.expanduser("~/.clawdbot/verifications.json")
    existing = []
    if os.path.exists(verifications_file):
        try:
            with open(verifications_file, 'r') as f:
                existing = json.load(f)
        except:
            pass
    existing.append(verification)
    with open(verifications_file, 'w') as f:
        json.dump(existing[-200:], f, indent=2)

    # Log cost (minimal — pre-assignment verification)
    cost = _log_cost(f"LEAD-{req.lead_id}", "ai_research_single", 1.00,
                     f"Pre-assignment verification for lead {req.lead_id}")

    return {
        "lead_id": req.lead_id,
        "verification": verification,
        "court_lookup": court_result,
        "verification_checks": verification_checks,
        "cost_logged": cost,
        "legal_note": "Only public records checked. No skip tracing or FCRA-restricted data used."
    }


@automation_router.get("/verify/{lead_id}")
async def get_verification(lead_id: str):
    """Get verification results for a lead"""
    verifications_file = os.path.expanduser("~/.clawdbot/verifications.json")
    if not os.path.exists(verifications_file):
        return {"lead_id": lead_id, "verifications": []}
    with open(verifications_file, 'r') as f:
        all_v = json.load(f)
    matches = [v for v in all_v if v.get("lead_id") == lead_id]
    return {"lead_id": lead_id, "verifications": matches}


# ============================================================
# ENFORCEMENT READINESS SCORING
# ============================================================

from debtor_data_model import get_enforcement_readiness, DEBTOR_DATA_FIELDS, CATEGORIES, INTAKE_LAYERS, UNLOCK_PATHS, OSINT_FIELDS, THIRD_PARTY_SERVICES


@automation_router.get("/debtor-model")
async def get_debtor_data_model():
    """Get the full debtor data model with field definitions"""
    return {"fields": DEBTOR_DATA_FIELDS, "categories": CATEGORIES,
            "intake_layers": INTAKE_LAYERS, "unlock_paths": UNLOCK_PATHS,
            "total_fields": len(DEBTOR_DATA_FIELDS)}


@automation_router.post("/enforcement-readiness")
async def calculate_enforcement_readiness(known_fields: dict):
    """Calculate enforcement readiness based on known debtor data.
    Pass a dict of field_id: value (truthy = known, falsy = unknown).
    Returns available/conditional/blocked methods + unlock path analysis."""
    return get_enforcement_readiness(known_fields)


# ============================================================
# PARTNER COMMISSION TRACKING
# ============================================================

PARTNER_COMMISSIONS_FILE = os.path.expanduser("~/.clawdbot/partner_commissions.json")


def _load_partner_commissions():
    if not os.path.exists(PARTNER_COMMISSIONS_FILE):
        return []
    with open(PARTNER_COMMISSIONS_FILE, 'r') as f:
        return json.load(f)


def _save_partner_commissions(data):
    os.makedirs(os.path.dirname(PARTNER_COMMISSIONS_FILE), exist_ok=True)
    with open(PARTNER_COMMISSIONS_FILE, 'w') as f:
        json.dump(data[-500:], f, indent=2)


class PartnerCommissionEntry(BaseModel):
    case_id: str
    partner_id: str
    partner_name: str
    payment_id: str
    payment_amount: float
    commission_rate: float  # percentage, e.g., 10.0 for 10%
    commission_amount: float
    status: str = "pending"  # pending, approved, paid
    notes: Optional[str] = None


@automation_router.post("/partner-commissions")
async def record_partner_commission(entry: PartnerCommissionEntry):
    """Record a partner commission on a referred case payment"""
    data = _load_partner_commissions()
    record = {
        "id": f"pc_{int(datetime.now().timestamp() * 1000)}",
        **entry.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    data.append(record)
    _save_partner_commissions(data)
    return {"ok": True, "commission": record}


@automation_router.get("/partner-commissions")
async def get_partner_commissions(partner_id: Optional[str] = None, status: Optional[str] = None):
    """Get partner commissions, optionally filtered"""
    data = _load_partner_commissions()
    if partner_id:
        data = [d for d in data if d.get("partner_id") == partner_id]
    if status:
        data = [d for d in data if d.get("status") == status]

    total_pending = sum(d.get("commission_amount", 0) for d in data if d.get("status") == "pending")
    total_paid = sum(d.get("commission_amount", 0) for d in data if d.get("status") == "paid")

    return {
        "commissions": data,
        "total_pending": round(total_pending, 2),
        "total_paid": round(total_paid, 2),
        "count": len(data)
    }


@automation_router.put("/partner-commissions/{commission_id}")
async def update_partner_commission(commission_id: str, status: str):
    """Update commission status (approve, pay, etc.)"""
    data = _load_partner_commissions()
    for d in data:
        if d.get("id") == commission_id:
            d["status"] = status
            d["updated_at"] = datetime.now(timezone.utc).isoformat()
            _save_partner_commissions(data)
            return {"ok": True, "commission": d}
    return {"error": "Commission not found"}


# ============================================================
# COST CATALOG INTEGRATION
# ============================================================

@automation_router.get("/cost-lookup/{cost_type}")
async def lookup_cost(cost_type: str, state: Optional[str] = None, county: Optional[str] = None):
    """Look up the actual cost for an action from the cost catalog.
    Checks jurisdiction overrides first, falls back to default."""

    # This queries the local cost catalog cache
    # In production, this would query Supabase directly
    COST_DEFAULTS = {
        "filing_fee": {"default": 25.00, "recoverable": True, "bill_to": "debtor",
            "overrides": {
                "WI": {"default": 20.00, "Milwaukee": 20.00, "Dane": 20.00},
                "MI": {"default": 15.00, "Wayne": 20.00, "Oakland": 15.00},
                "IN": {"default": 25.00, "Lake": 25.00, "Marion": 30.00},
                "IL": {"default": 30.00, "Cook": 40.00, "DuPage": 30.00},
                "MN": {"default": 20.00, "Hennepin": 25.00, "Ramsey": 25.00},
            }},
        "service_fee": {"default": 50.00, "recoverable": True, "bill_to": "debtor",
            "overrides": {
                "WI": {"default": 50.00}, "MI": {"default": 50.00},
                "IN": {"default": 50.00}, "IL": {"default": 60.00}, "MN": {"default": 50.00},
            }},
        "sheriff_fee": {"default": 75.00, "recoverable": True, "bill_to": "debtor",
            "overrides": {
                "WI": {"default": 75.00, "Milwaukee": 85.00},
                "MI": {"default": 65.00, "Wayne": 75.00},
                "IN": {"default": 75.00}, "IL": {"default": 80.00, "Cook": 95.00},
                "MN": {"default": 75.00},
            }},
        "ai_research_suite": {"default": 3.00, "recoverable": True, "bill_to": "debtor"},
        "ai_research_single": {"default": 1.00, "recoverable": True, "bill_to": "debtor"},
        "ai_drafting": {"default": 2.00, "recoverable": True, "bill_to": "debtor"},
        "ai_strategy": {"default": 2.00, "recoverable": True, "bill_to": "debtor"},
        "ai_form_fill": {"default": 1.50, "recoverable": True, "bill_to": "debtor"},
        "skip_trace": {"default": 15.00, "recoverable": True, "bill_to": "debtor"},
        "publication_notice": {"default": 100.00, "recoverable": True, "bill_to": "debtor"},
    }

    catalog_entry = COST_DEFAULTS.get(cost_type, {"default": 0, "recoverable": False})
    amount = catalog_entry["default"]

    # Check state override
    if state and "overrides" in catalog_entry:
        state_overrides = catalog_entry["overrides"].get(state.upper(), {})
        if county and county in state_overrides:
            amount = state_overrides[county]
        elif "default" in state_overrides:
            amount = state_overrides["default"]

    return {
        "cost_type": cost_type,
        "amount": amount,
        "state": state,
        "county": county,
        "recoverable": catalog_entry.get("recoverable", False),
        "bill_to": catalog_entry.get("bill_to", "internal"),
        "source": "cost_catalog"
    }


# ============================================================
# LIVING COST CATALOG — Auto-learns, admin-controlled markup
# ============================================================

LIVING_CATALOG_FILE = os.path.expanduser("~/.clawdbot/living_cost_catalog.json")


def _load_catalog():
    if not os.path.exists(LIVING_CATALOG_FILE):
        return {}
    with open(LIVING_CATALOG_FILE, 'r') as f:
        return json.load(f)


def _save_catalog(catalog):
    os.makedirs(os.path.dirname(LIVING_CATALOG_FILE), exist_ok=True)
    with open(LIVING_CATALOG_FILE, 'w') as f:
        json.dump(catalog, f, indent=2)


class CostCatalogEntry(BaseModel):
    cost_type: str          # filing_fee, service_fee, sheriff_fee, skip_trace, ai_research, etc.
    state: Optional[str] = None
    county: Optional[str] = None
    our_cost: float         # What it actually costs us
    client_charge: float    # What we charge / add to judgment
    recoverable: bool = True
    description: Optional[str] = None
    source: str = "manual"  # manual, auto_learned, agent


def _catalog_key(cost_type: str, state: str = "", county: str = "") -> str:
    parts = [cost_type]
    if state: parts.append(state.upper())
    if county: parts.append(county)
    return "|".join(parts)


@automation_router.post("/catalog/record")
async def record_cost_to_catalog(entry: CostCatalogEntry):
    """Record or update a cost in the living catalog. Called by agents when encountering new costs,
    or manually by admin to set/adjust pricing."""
    catalog = _load_catalog()
    key = _catalog_key(entry.cost_type, entry.state or "", entry.county or "")

    existing = catalog.get(key)
    is_new = existing is None

    catalog[key] = {
        **entry.model_dump(),
        "key": key,
        "last_updated": datetime.now(timezone.utc).isoformat(),
        "last_verified": datetime.now(timezone.utc).isoformat(),
        "update_count": (existing.get("update_count", 0) + 1) if existing else 1,
    }
    _save_catalog(catalog)

    return {
        "ok": True,
        "action": "created" if is_new else "updated",
        "key": key,
        "entry": catalog[key]
    }


@automation_router.get("/catalog/lookup")
async def catalog_lookup(cost_type: str, state: Optional[str] = None, county: Optional[str] = None):
    """Look up cost from the living catalog. Checks county → state → default in order."""
    catalog = _load_catalog()

    # Try county-specific first
    if state and county:
        key = _catalog_key(cost_type, state, county)
        if key in catalog:
            return {"found": True, "level": "county", **catalog[key]}

    # Try state-level
    if state:
        key = _catalog_key(cost_type, state)
        if key in catalog:
            return {"found": True, "level": "state", **catalog[key]}

    # Try default
    key = _catalog_key(cost_type)
    if key in catalog:
        return {"found": True, "level": "default", **catalog[key]}

    return {"found": False, "cost_type": cost_type, "state": state, "county": county,
            "message": "Not in catalog. Will be recorded on first use."}


@automation_router.get("/catalog/all")
async def get_full_catalog():
    """Get the entire living cost catalog"""
    catalog = _load_catalog()
    entries = sorted(catalog.values(), key=lambda x: x.get("cost_type", "") + x.get("state", "") + x.get("county", ""))

    # Group by cost_type
    by_type = {}
    for e in entries:
        ct = e.get("cost_type", "unknown")
        if ct not in by_type:
            by_type[ct] = []
        by_type[ct].append(e)

    return {
        "catalog": entries,
        "by_type": by_type,
        "total_entries": len(entries),
        "types": list(by_type.keys())
    }


@automation_router.post("/catalog/auto-learn")
async def auto_learn_cost(cost_type: str, state: str, county: str, actual_cost: float,
                          description: Optional[str] = None):
    """Called by agents when they encounter a new cost during enforcement.
    Records the actual cost and applies default markup."""
    catalog = _load_catalog()
    key = _catalog_key(cost_type, state, county)

    if key in catalog:
        # Already known — don't overwrite admin-set pricing
        return {"ok": True, "action": "already_exists", "entry": catalog[key]}

    # Auto-learn with default markup rules
    MARKUP_RULES = {
        "filing_fee": 1.0,     # Pass-through, no markup
        "service_fee": 1.0,    # Pass-through
        "sheriff_fee": 1.0,    # Pass-through
        "publication_notice": 1.0,
        "skip_trace": 1.5,     # 50% markup
        "ai_research_suite": 150.0,  # $0.02 actual → $3.00 charge
        "ai_research_single": 50.0,
        "ai_drafting": 100.0,
        "ai_strategy": 100.0,
        "ai_form_fill": 75.0,
    }

    markup = MARKUP_RULES.get(cost_type, 1.0)
    if markup > 10:
        # Multiplicative markup (for AI costs)
        client_charge = round(actual_cost * markup, 2)
    else:
        # Percentage markup
        client_charge = round(actual_cost * markup, 2)

    # For pass-through costs, charge is same as actual
    if markup == 1.0:
        client_charge = actual_cost

    catalog[key] = {
        "cost_type": cost_type,
        "state": state.upper(),
        "county": county,
        "our_cost": actual_cost,
        "client_charge": client_charge,
        "recoverable": True,
        "description": description or f"Auto-learned: {cost_type} in {county}, {state}",
        "source": "auto_learned",
        "key": key,
        "last_updated": datetime.now(timezone.utc).isoformat(),
        "last_verified": datetime.now(timezone.utc).isoformat(),
        "update_count": 1,
    }
    _save_catalog(catalog)

    return {"ok": True, "action": "auto_learned", "entry": catalog[key]}


@automation_router.get("/catalog/stale")
async def check_stale_entries(days: int = 180):
    """Find catalog entries that haven't been verified in X days. Watchtower uses this."""
    catalog = _load_catalog()
    now = datetime.now(timezone.utc)
    stale = []
    for key, entry in catalog.items():
        last_verified = entry.get("last_verified", "2020-01-01T00:00:00+00:00")
        try:
            verified_dt = datetime.fromisoformat(last_verified.replace("Z", "+00:00"))
            age_days = (now - verified_dt).days
            if age_days > days:
                stale.append({**entry, "age_days": age_days})
        except:
            stale.append({**entry, "age_days": 999})

    return {"stale_entries": stale, "total": len(stale), "threshold_days": days}
