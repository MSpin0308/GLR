"""Case Workflow Automation — Pre-qualifying checks, auto-advancement,
contract generation, and acknowledgment flow."""

import os
import json
import logging
from datetime import datetime, timezone, timedelta
from typing import Optional
from fastapi import APIRouter
from pydantic import BaseModel

logger = logging.getLogger(__name__)

case_workflow_automation = APIRouter(prefix="/api/glrs/case-workflow")

# Pre-qualifying thresholds
MIN_JUDGMENT_AMOUNT = 1000

# Judgment expiration by state (years)
JUDGMENT_LIFE = {"MI": 10, "MN": 10, "IN": 20, "WI": 20, "IL": 7}
VALID_STATES = set(JUDGMENT_LIFE.keys())


class CasePreQualifyRequest(BaseModel):
    case_id: str
    case_number: Optional[str] = None
    judgment_state: str
    judgment_county: Optional[str] = None
    judgment_amount: float
    judgment_date: Optional[str] = None
    court_case_number: Optional[str] = None
    debtor_name: str
    debtor_first_name: Optional[str] = None
    debtor_last_name: Optional[str] = None
    has_bankruptcy_filing: Optional[bool] = None
    debtor_bankruptcy_status: Optional[str] = None
    organization_id: Optional[str] = None


def _check_judgment_expired(state: str, judgment_date_str: Optional[str]) -> dict:
    """Check if judgment has expired based on state rules"""
    if not judgment_date_str:
        return {"check": "judgment_expiration", "status": "warning",
                "message": "No judgment date provided — cannot verify expiration", "blocking": False}

    try:
        jdate = datetime.fromisoformat(judgment_date_str.replace("Z", "+00:00"))
        if jdate.tzinfo is None:
            from datetime import timezone as tz
            jdate = jdate.replace(tzinfo=tz.utc)
    except:
        try:
            jdate = datetime.strptime(judgment_date_str[:10], "%Y-%m-%d").replace(tzinfo=timezone.utc)
        except:
            return {"check": "judgment_expiration", "status": "warning",
                    "message": "Could not parse judgment date", "blocking": False}

    life_years = JUDGMENT_LIFE.get(state.upper(), 10)
    expiration = jdate + timedelta(days=life_years * 365)
    now = datetime.now(timezone.utc)
    days_remaining = (expiration - now).days

    if days_remaining <= 0:
        return {"check": "judgment_expiration", "status": "fail",
                "message": f"Judgment EXPIRED {abs(days_remaining)} days ago. {state} has {life_years}-year limit.",
                "blocking": True, "days_remaining": days_remaining}
    elif days_remaining <= 180:
        return {"check": "judgment_expiration", "status": "warning",
                "message": f"Judgment expires in {days_remaining} days. Consider renewal.",
                "blocking": False, "days_remaining": days_remaining}
    else:
        return {"check": "judgment_expiration", "status": "pass",
                "message": f"Judgment valid. {days_remaining} days remaining ({life_years}-year limit in {state}).",
                "blocking": False, "days_remaining": days_remaining}


@case_workflow_automation.post("/pre-qualify")
async def pre_qualify_case(req: CasePreQualifyRequest):
    """Run all pre-qualifying checks on a submitted case.
    Returns pass/fail for each check and overall recommendation."""

    checks = []
    blockers = []
    warnings = []

    # 1. Valid State
    state = req.judgment_state.upper()
    if state in VALID_STATES:
        checks.append({"check": "valid_state", "status": "pass",
                        "message": f"{state} is in our service area", "blocking": False})
    else:
        checks.append({"check": "valid_state", "status": "fail",
                        "message": f"{state} is NOT in our service area (MI/IN/IL/WI/MN only)", "blocking": True})
        blockers.append("invalid_state")

    # 2. Minimum Amount
    if req.judgment_amount >= MIN_JUDGMENT_AMOUNT:
        checks.append({"check": "minimum_amount", "status": "pass",
                        "message": f"${req.judgment_amount:,.2f} meets minimum ($1,000)", "blocking": False})
    else:
        checks.append({"check": "minimum_amount", "status": "fail",
                        "message": f"${req.judgment_amount:,.2f} below $1,000 minimum", "blocking": True})
        blockers.append("below_minimum")

    # 3. Judgment Expiration
    expiration_check = _check_judgment_expired(state, req.judgment_date)
    checks.append(expiration_check)
    if expiration_check["status"] == "fail":
        blockers.append("judgment_expired")
    elif expiration_check["status"] == "warning":
        warnings.append("expiration_approaching")

    # 4. Court Case Number
    if req.court_case_number and req.court_case_number.strip():
        checks.append({"check": "court_case_number", "status": "pass",
                        "message": f"Case number provided: {req.court_case_number}", "blocking": False})

        # Try to verify with court tool (WI only returns real data)
        try:
            import httpx
            verify = httpx.post("http://localhost:8001/api/tools/court/lookup",
                json={"state": state, "county": req.judgment_county or "",
                      "case_number": req.court_case_number, "requesting_agent": "research"},
                timeout=15)
            if verify.status_code == 200:
                court_data = verify.json()
                if court_data.get("status") == "found":
                    checks.append({"check": "court_verification", "status": "pass",
                                    "message": f"Case VERIFIED in {court_data.get('court_system', '')}",
                                    "blocking": False, "court_data": court_data.get("judgment_data")})
                elif court_data.get("status") == "not_found":
                    checks.append({"check": "court_verification", "status": "fail",
                                    "message": "Case NOT FOUND in court system",
                                    "blocking": True, "lookup_url": court_data.get("lookup_url")})
                    blockers.append("case_not_found")
                else:
                    checks.append({"check": "court_verification", "status": "info",
                                    "message": f"Manual verification needed — {court_data.get('court_system', '')}",
                                    "blocking": False, "lookup_url": court_data.get("lookup_url")})
                    warnings.append("manual_court_check_needed")
        except:
            checks.append({"check": "court_verification", "status": "info",
                            "message": "Court verification unavailable", "blocking": False})
    else:
        checks.append({"check": "court_case_number", "status": "warning",
                        "message": "No court case number provided — manual verification required",
                        "blocking": False})
        warnings.append("no_case_number")

    # 5. Bankruptcy Check (from our data + PACER if available)
    if req.has_bankruptcy_filing is True or req.debtor_bankruptcy_status == "yes":
        checks.append({"check": "bankruptcy", "status": "fail",
                        "message": "Debtor flagged for ACTIVE BANKRUPTCY (client-reported)", "blocking": True})
        blockers.append("bankruptcy_active")
    else:
        # Try PACER search (deduplicates automatically)
        pacer_result = None
        debtor_name = req.debtor_name or f"{req.debtor_first_name or ''} {req.debtor_last_name or ''}".strip()
        debtor_parts = debtor_name.split()
        if len(debtor_parts) >= 2:
            try:
                import httpx as httpx_sync
                pacer_resp = httpx_sync.post(
                    "http://localhost:8001/api/tools/pacer/bankruptcy-check",
                    params={
                        "last_name": debtor_parts[-1],
                        "first_name": debtor_parts[0],
                        "state": state,
                        "case_id": req.case_id,
                        "requesting_agent": "prequalify"
                    },
                    timeout=8
                )
                if pacer_resp.status_code == 200:
                    pacer_result = pacer_resp.json()
            except:
                pass

        if pacer_result and pacer_result.get("bankruptcy_active"):
            checks.append({"check": "bankruptcy_pacer", "status": "fail",
                            "message": f"PACER: Active bankruptcy found — {pacer_result.get('bankruptcy_count', 0)} filing(s)",
                            "blocking": True, "details": pacer_result.get("details", [])})
            blockers.append("bankruptcy_active_pacer")
        elif pacer_result and pacer_result.get("bankruptcy_found"):
            # Has bankruptcy history but not currently active
            checks.append({"check": "bankruptcy_pacer", "status": "warning",
                            "message": f"PACER: Previous bankruptcy found (discharged/dismissed) — {pacer_result.get('bankruptcy_count', 0)} filing(s)",
                            "blocking": False, "details": pacer_result.get("details", [])})
            warnings.append("bankruptcy_history")
        elif pacer_result and pacer_result.get("status") == "pacer_unavailable":
            checks.append({"check": "bankruptcy_pacer", "status": "warning",
                            "message": "PACER search unavailable — manual bankruptcy check recommended",
                            "blocking": False})
            warnings.append("pacer_unavailable")
        elif pacer_result and pacer_result.get("from_cache"):
            checks.append({"check": "bankruptcy_pacer", "status": "pass",
                            "message": "PACER: No bankruptcy found (cached result)", "blocking": False})
        elif pacer_result:
            checks.append({"check": "bankruptcy_pacer", "status": "pass",
                            "message": "PACER: No bankruptcy filings found", "blocking": False})
        elif req.debtor_bankruptcy_status == "unknown" or req.has_bankruptcy_filing is None:
            checks.append({"check": "bankruptcy", "status": "warning",
                            "message": "Bankruptcy status unknown — PACER search failed, verify manually",
                            "blocking": False})
            warnings.append("bankruptcy_unknown")
        else:
            checks.append({"check": "bankruptcy", "status": "pass",
                            "message": "No bankruptcy flagged (client-reported)", "blocking": False})

    # 6. Debtor Conflict Check (check our database for previous rejections)
    debtor_name = req.debtor_name or f"{req.debtor_first_name or ''} {req.debtor_last_name or ''}".strip()
    # This would query Supabase in production — for now, check local records
    conflict_file = os.path.expanduser("~/.clawdbot/debtor_conflicts.json")
    conflicts = []
    if os.path.exists(conflict_file):
        with open(conflict_file, 'r') as f:
            all_conflicts = json.load(f)
        conflicts = [c for c in all_conflicts if
                     c.get("debtor_name", "").lower() == debtor_name.lower()]

    if conflicts:
        reasons = [c.get("reason", "unknown") for c in conflicts]
        checks.append({"check": "debtor_conflict", "status": "warning",
                        "message": f"Debtor has {len(conflicts)} previous rejection(s): {', '.join(reasons)}",
                        "blocking": False, "conflicts": conflicts})
        warnings.append("debtor_previously_rejected")
    else:
        checks.append({"check": "debtor_conflict", "status": "pass",
                        "message": "No previous debtor conflicts found", "blocking": False})

    # 7. Data Completeness
    completeness_issues = []
    if not debtor_name: completeness_issues.append("debtor name missing")
    if not req.judgment_county: completeness_issues.append("county missing")
    if not req.judgment_date: completeness_issues.append("judgment date missing")

    if completeness_issues:
        checks.append({"check": "data_completeness", "status": "warning",
                        "message": f"Missing: {', '.join(completeness_issues)}", "blocking": False})
        warnings.append("incomplete_data")
    else:
        checks.append({"check": "data_completeness", "status": "pass",
                        "message": "All required fields provided", "blocking": False})

    # Overall recommendation
    has_blockers = len(blockers) > 0
    has_warnings = len(warnings) > 0
    needs_manual_check = "manual_court_check_needed" in warnings or "no_case_number" in warnings

    if has_blockers:
        recommendation = "reject"
        reason = f"Blocked by: {', '.join(blockers)}"
        auto_advance = False
    elif "debtor_previously_rejected" in warnings:
        recommendation = "review"
        reason = "Debtor has previous rejections — manual review required"
        auto_advance = False
    elif needs_manual_check and has_warnings:
        recommendation = "review"
        reason = "Court verification needed + other warnings"
        auto_advance = False
    elif needs_manual_check:
        recommendation = "review"
        reason = "Court verification needed — manual check required"
        auto_advance = False
    elif has_warnings:
        recommendation = "approve_with_notes"
        reason = f"Passed with warnings: {', '.join(warnings)}"
        auto_advance = True
    else:
        recommendation = "auto_approve"
        reason = "All checks passed — ready for contract"
        auto_advance = True

    # Log pre-qualification to audit trail and costs
    try:
        from mongodb_core import get_db as get_main_db
        adb = get_main_db()
        if adb is not None:
            now_ts = datetime.now(timezone.utc).isoformat()
            await adb.audit_log.insert_one({
                "entity_type": "case", "entity_id": req.case_id,
                "action": f"pre_qualification_{recommendation}",
                "details": {"recommendation": recommendation, "reason": reason,
                            "checks_count": len(checks), "blockers": blockers, "warnings": warnings},
                "created_at": now_ts,
            })
            pacer_ran = any(c.get("check") == "bankruptcy_pacer" for c in checks)
            court_verify_ran = any(c.get("check") == "court_verification" and c.get("status") == "pass" for c in checks)
            total_cost = (0.10 if pacer_ran else 0) + (0.05 if court_verify_ran else 0)
            if total_cost > 0:
                await adb.enforcement_costs.insert_one({
                    "case_id": req.case_id, "method_id": "pre_qualification",
                    "cost_type": "pre_qualification_checks", "vendor": "internal",
                    "description": f"Pre-qualification checks",
                    "amount": total_cost, "billable_to_client": False, "recoverable": False,
                    "created_at": now_ts,
                })
    except Exception:
        pass

    return {
        "case_id": req.case_id,
        "checks": checks,
        "blockers": blockers,
        "warnings": warnings,
        "recommendation": recommendation,
        "reason": reason,
        "auto_advance": auto_advance,
        "next_stage": "contract_sent" if auto_advance else "case_review",
        "checked_at": datetime.now(timezone.utc).isoformat(),
    }


@case_workflow_automation.post("/advance/{case_id}")
async def advance_case_stage(case_id: str, current_stage: str, action: str = "advance",
                              notes: Optional[str] = None):
    """Advance a case through the workflow stages"""
    STAGE_ORDER = [
        "case_review", "contract_sent", "contract_review",
        "acknowledgment_sent", "notarization_review", "ready_to_activate", "activated"
    ]

    if current_stage not in STAGE_ORDER:
        return {"error": f"Unknown stage: {current_stage}"}

    current_idx = STAGE_ORDER.index(current_stage)

    if action == "advance":
        if current_idx + 1 >= len(STAGE_ORDER):
            return {"error": "Already at final stage"}
        next_stage = STAGE_ORDER[current_idx + 1]
    elif action == "reject":
        next_stage = "rejected"
    elif action == "hold":
        next_stage = "on_hold"
    elif action == "archive":
        next_stage = "archived"
    else:
        return {"error": f"Unknown action: {action}"}

    # Determine what should happen at each transition
    transition_actions = {
        "contract_sent": {"email": "contract_ready", "generate": "contract"},
        "contract_review": {"email": None, "verify": "signature"},
        "acknowledgment_sent": {"email": "acknowledgment_ready", "generate": "acknowledgment"},
        "notarization_review": {"email": None, "verify": "notarization"},
        "ready_to_activate": {"email": "ready_to_activate"},
        "activated": {"email": "case_activated", "action": "lock_commission_snapshot"},
    }

    transition = transition_actions.get(next_stage, {})

    return {
        "case_id": case_id,
        "previous_stage": current_stage,
        "new_stage": next_stage,
        "action": action,
        "notes": notes,
        "transition_actions": transition,
        "advanced_at": datetime.now(timezone.utc).isoformat(),
    }


@case_workflow_automation.get("/stages")
async def get_workflow_stages():
    """Get the case workflow stage definitions"""
    return {
        "stages": [
            {"id": "case_review", "label": "Case Review", "description": "Pre-qualifying checks + human review if needed", "auto": True},
            {"id": "contract_sent", "label": "Contract Sent", "description": "Contract generated and sent to client dashboard", "auto": True},
            {"id": "contract_review", "label": "Contract Signed", "description": "Client signed electronically — signature verified", "auto": True},
            {"id": "acknowledgment_sent", "label": "Acknowledgment Sent", "description": "Acknowledgment of Assignment generated and sent", "auto": True},
            {"id": "notarization_review", "label": "Notarization Review", "description": "Client uploaded notarized document — HUMAN verifies seal", "auto": False},
            {"id": "ready_to_activate", "label": "Ready to Activate", "description": "All documents verified — one click to activate", "auto": False},
            {"id": "activated", "label": "Activated", "description": "Case active — enforcement can begin", "auto": False},
        ],
        "auto_stages": ["case_review", "contract_sent", "contract_review", "acknowledgment_sent"],
        "human_stages": ["notarization_review", "ready_to_activate", "activated"],
    }
